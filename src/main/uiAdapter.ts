import type {
  ComparisonGroup,
  Product,
  SearchResponse,
  StoreId,
  StoreSearchStatus,
} from '../shared/types';
import type {
  DispersionAlert,
  ProductMatchGroup,
  SearchRequestParams,
  StoreHealthStatus,
  StoreOffer,
  UiSearchResponse,
} from '../shared/ui-types';

const STORE_IDS: StoreId[] = ['construplaza', 'epa', 'ellagar'];
const USD_TO_CRC_RATE = 515;
const DISPERSION_RATIO_THRESHOLD = 3.0;

let latestHealthSnapshot: StoreHealthStatus[] = [
  {
    storeId: 'construplaza',
    online: true,
    avgLatencyMs: 0,
    lastCheckedIso: new Date().toISOString(),
  },
  {
    storeId: 'epa',
    online: true,
    avgLatencyMs: 0,
    lastCheckedIso: new Date().toISOString(),
  },
  {
    storeId: 'ellagar',
    online: true,
    avgLatencyMs: 0,
    lastCheckedIso: new Date().toISOString(),
  },
];

function toCRC(product: Product): number {
  if (product.moneda === 'USD') {
    return Math.round(product.precio * USD_TO_CRC_RATE);
  }
  return Math.round(product.precio);
}

function inferCategory(normalizedTitle: string): string {
  const t = normalizedTitle.toLowerCase();
  if (/\b(pvc|cpvc|tubo|niple|codo|tee|llave|valvula|sifon|grifo|galvanizado)\b/.test(t)) {
    return 'Plomería / Tubería';
  }
  if (/\b(breaker|cable|alambre|thhn|tomacorriente|interruptor|panel|centro de carga|volt|amp)\b/.test(t)) {
    return 'Electricidad';
  }
  if (/\b(cemento|mortero|varilla|block|arena|piedra|yeso|gypsum|lamina)\b/.test(t)) {
    return 'Obra Gris / Construcción';
  }
  if (/\b(tornillo|clavo|perno|tuerca|arandela|anclaje|bisagra|corredera)\b/.test(t)) {
    return 'Fijaciones / Herrajes';
  }
  if (/\b(taladro|disco|broca|sierra|soldadura|electrodo|esmeril|martillo)\b/.test(t)) {
    return 'Herramientas / Soldadura';
  }
  if (/\b(pintura|brocha|rodillo|sellador|impermeabilizante|solvente|thinner)\b/.test(t)) {
    return 'Pinturas / Acabados';
  }
  return 'Ferretería General';
}

function formatUnitLabel(product: Product): string {
  if (product.cantidadEmpaque && product.cantidadEmpaque > 1) {
    return `paq. ${product.cantidadEmpaque} ${product.unidad ?? 'u'}`.trim();
  }
  return product.unidad?.trim() || 'c/u';
}

export function adaptStoreHealth(
  statuses: StoreSearchStatus[]
): StoreHealthStatus[] {
  const nowIso = new Date().toISOString();
  const statusMap = new Map(statuses.map((s) => [s.tienda, s]));

  latestHealthSnapshot = STORE_IDS.map((storeId) => {
    const st = statusMap.get(storeId);
    if (!st) {
      const prev = latestHealthSnapshot.find((h) => h.storeId === storeId);
      return (
        prev ?? {
          storeId,
          online: true,
          avgLatencyMs: 0,
          lastCheckedIso: nowIso,
        }
      );
    }

    return {
      storeId,
      online: st.estado === 'ok',
      avgLatencyMs: Math.round(st.tiempoMs),
      lastCheckedIso: nowIso,
      errorMessage: st.estado !== 'ok' ? st.mensaje ?? st.estado : undefined,
    };
  });

  return latestHealthSnapshot;
}

export function getLatestStoreHealth(): StoreHealthStatus[] {
  return latestHealthSnapshot;
}

export function adaptComparisonGroup(
  group: ComparisonGroup,
  latencyByStore: Map<StoreId, number>
): ProductMatchGroup {
  const offers: Partial<Record<StoreId, StoreOffer>> = {};
  const pricedOffers: Array<{ storeId: StoreId; priceCRC: number }> = [];

  for (const storeId of STORE_IDS) {
    const prod = group.ofertas[storeId];
    if (!prod) continue;

    const priceCRC = toCRC(prod);
    pricedOffers.push({ storeId, priceCRC });

    offers[storeId] = {
      storeId,
      sku: prod.sku,
      rawTitle: prod.nombre,
      priceCRC,
      unitLabel: formatUnitLabel(prod),
      inStock: prod.disponible,
      productUrl: prod.enlace,
      imageUrl: prod.imagen,
      latencyMs: latencyByStore.get(storeId) ?? 0,
    };
  }

  pricedOffers.sort((a, b) => a.priceCRC - b.priceCRC);

  const bestEntry = pricedOffers[0] ?? {
    storeId: group.mejorPrecio.tienda,
    priceCRC: Math.round(group.mejorPrecio.precio),
  };
  const worstEntry = pricedOffers[pricedOffers.length - 1] ?? bestEntry;

  const maxSavingsCRC = Math.max(0, worstEntry.priceCRC - bestEntry.priceCRC);
  const maxSavingsPercent =
    worstEntry.priceCRC > 0 ? (maxSavingsCRC / worstEntry.priceCRC) * 100 : 0;

  let dispersion: DispersionAlert | undefined;
  if (
    pricedOffers.length >= 2 &&
    bestEntry.priceCRC > 0 &&
    worstEntry.priceCRC / bestEntry.priceCRC >= DISPERSION_RATIO_THRESHOLD
  ) {
    const ratio = Number((worstEntry.priceCRC / bestEntry.priceCRC).toFixed(2));
    dispersion = {
      detected: true,
      ratio,
      minPriceCRC: bestEntry.priceCRC,
      maxPriceCRC: worstEntry.priceCRC,
      reason: `Dispersión ${ratio}× entre tiendas (${group.medida ?? 'equivalencia verificada'}): revisa presentación o precio atípico en catálogo.`,
    };

    for (const storeId of STORE_IDS) {
      const offer = offers[storeId];
      if (
        offer &&
        offer.priceCRC >= bestEntry.priceCRC * DISPERSION_RATIO_THRESHOLD
      ) {
        offer.isDispersionOutlier = true;
      }
    }
  } else if (group.presentacionesMixtas) {
    dispersion = {
      detected: true,
      ratio:
        bestEntry.priceCRC > 0
          ? Number((worstEntry.priceCRC / bestEntry.priceCRC).toFixed(2))
          : 1,
      minPriceCRC: bestEntry.priceCRC,
      maxPriceCRC: worstEntry.priceCRC,
      reason:
        'Presentaciones o cantidades de empaque mixtas detectadas entre tiendas.',
    };
  }

  const isoSpecs = [
    group.medida,
    group.unidad,
    group.codigoFabricante ? `Ref: ${group.codigoFabricante}` : undefined,
  ].filter((v): v is string => Boolean(v && v.trim()));

  return {
    groupId: group.id,
    normalizedTitle: group.nombreNormalizado,
    category: inferCategory(group.nombreNormalizado),
    isoSpecs,
    brand: group.marca,
    offers,
    bestStoreId: bestEntry.storeId,
    bestPriceCRC: bestEntry.priceCRC,
    maxSavingsCRC,
    maxSavingsPercent,
    storeCount: pricedOffers.length,
    dispersion,
  };
}

export function adaptSearchResponse(
  backendResponse: SearchResponse,
  params: SearchRequestParams,
  elapsedMs: number
): UiSearchResponse {
  const health = adaptStoreHealth(backendResponse.estadosTiendas);
  const latencyByStore = new Map<StoreId, number>(
    backendResponse.estadosTiendas.map((s) => [s.tienda, Math.round(s.tiempoMs)])
  );

  let adaptedGroups = backendResponse.grupos.map((g) =>
    adaptComparisonGroup(g, latencyByStore)
  );

  if (params.onlyMultiStore) {
    adaptedGroups = adaptedGroups.filter((g) => g.storeCount >= 2);
  }
  if (params.hideDispersionOutliers) {
    adaptedGroups = adaptedGroups.filter((g) => !g.dispersion?.detected);
  }

  return {
    query: backendResponse.query,
    totalGroups: adaptedGroups.length,
    multiStoreGroups: adaptedGroups.filter((g) => g.storeCount >= 2).length,
    elapsedMs: Math.max(1, Math.round(elapsedMs)),
    groups: adaptedGroups,
    health,
  };
}