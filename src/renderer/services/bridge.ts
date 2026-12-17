import type {
  ProductMatchGroup,
  SearchRequestParams,
  UiSearchResponse,
  StoreHealthStatus,
  StoreId,
  StoreMeta,
} from '../../shared/ui-types';

export const STORES_META: Record<StoreId, StoreMeta> = {
  construplaza: {
    id: 'construplaza',
    name: 'Construplaza',
    shortName: 'Construplaza',
    accentHex: '#38BDF8',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    badgeText: '#7DD3FC',
  },
  epa: {
    id: 'epa',
    name: 'Ferretería EPA',
    shortName: 'EPA',
    accentHex: '#FACC15',
    badgeBg: 'rgba(250, 204, 21, 0.14)',
    badgeText: '#FDE047',
  },
  ellagar: {
    id: 'ellagar',
    name: 'El Lagar',
    shortName: 'El Lagar',
    accentHex: '#FB7185',
    badgeBg: 'rgba(251, 113, 133, 0.14)',
    badgeText: '#FDA4AF',
  },
};

export const STORE_ORDER: StoreId[] = ['construplaza', 'epa', 'ellagar'];

const MOCK_HEALTH: StoreHealthStatus[] = [
  {
    storeId: 'construplaza',
    online: true,
    avgLatencyMs: 148,
    lastCheckedIso: new Date().toISOString(),
  },
  {
    storeId: 'epa',
    online: true,
    avgLatencyMs: 219,
    lastCheckedIso: new Date().toISOString(),
  },
  {
    storeId: 'ellagar',
    online: true,
    avgLatencyMs: 408,
    lastCheckedIso: new Date().toISOString(),
  },
];

const FALLBACK_CATALOG: ProductMatchGroup[] = [
  {
    groupId: 'grp-pvc-32mm-sdr26',
    normalizedTitle: 'Tubo PVC Agua Potable 32 mm (1-1/4") SDR-26 × 6 m',
    category: 'Plomería / Tubería',
    isoSpecs: ['32 mm ↔ 1-1/4"', 'SDR-26', '6 m'],
    brand: 'Durman',
    offers: {
      construplaza: {
        storeId: 'construplaza',
        sku: 'CP-104892',
        rawTitle: 'Tubo PVC potable 1-1/4" (32mm) SDR 26 6m Durman',
        priceCRC: 4890,
        unitLabel: 'c/u (6 m)',
        inStock: true,
        productUrl: 'https://www.construplaza.com',
        latencyMs: 142,
      },
      epa: {
        storeId: 'epa',
        sku: 'EPA-229104',
        rawTitle: 'Tubo PVC 32 mm 1 1/4 pulg SDR-26 6 metros',
        priceCRC: 5150,
        unitLabel: 'c/u (6 m)',
        inStock: true,
        productUrl: 'https://cr.epaenlinea.com',
        latencyMs: 215,
      },
      ellagar: {
        storeId: 'ellagar',
        sku: 'LG-88341',
        rawTitle: 'Tubo PVC presion 1-1/4" SDR26 6m',
        priceCRC: 4720,
        unitLabel: 'c/u (6 m)',
        inStock: true,
        productUrl: 'https://www.ellagar.com',
        latencyMs: 398,
      },
    },
    bestStoreId: 'ellagar',
    bestPriceCRC: 4720,
    maxSavingsCRC: 430,
    maxSavingsPercent: 8.3,
    storeCount: 3,
  },
  {
    groupId: 'grp-niple-hg-12x18',
    normalizedTitle: 'Niple Hierro Galvanizado 1/2" × 18" (12 × 450 mm) Rosca NPT',
    category: 'Plomería / Hierro Galvanizado',
    isoSpecs: ['12 mm ↔ 1/2"', '450 mm ↔ 18"', 'NPT'],
    offers: {
      construplaza: {
        storeId: 'construplaza',
        sku: 'CP-33019',
        rawTitle: 'Niple hierro galvanizado 12 x 450 mm (1/2" x 18")',
        priceCRC: 5525,
        unitLabel: 'c/u',
        inStock: true,
        productUrl: 'https://www.construplaza.com',
        latencyMs: 151,
        isDispersionOutlier: true,
      },
      epa: {
        storeId: 'epa',
        sku: 'EPA-119044',
        rawTitle: 'Niple hierro galvanizado 1/2" x 18"',
        priceCRC: 1300,
        unitLabel: 'c/u',
        inStock: true,
        productUrl: 'https://cr.epaenlinea.com',
        latencyMs: 224,
      },
    },
    bestStoreId: 'epa',
    bestPriceCRC: 1300,
    maxSavingsCRC: 4225,
    maxSavingsPercent: 76.5,
    storeCount: 2,
    dispersion: {
      detected: true,
      ratio: 4.25,
      minPriceCRC: 1300,
      maxPriceCRC: 5525,
      reason:
        'Dispersión 4.25× detectada: coincidencia dimensional ISO 80000 verificada (12×450 mm = 1/2"×18"), precio atípico en catálogo.',
    },
  },
  {
    groupId: 'grp-breaker-2p-40a',
    normalizedTitle: 'Interruptor Termomagnético (Breaker) 2 Polos 40A Enchufable',
    category: 'Electricidad / Protección',
    isoSpecs: ['2P', '40 A', '120/240V'],
    brand: 'Square D / Schneider',
    offers: {
      construplaza: {
        storeId: 'construplaza',
        sku: 'CP-50921',
        rawTitle: 'Breaker enchufable 2P 40A QO240 Square D',
        priceCRC: 12450,
        unitLabel: 'c/u',
        inStock: true,
        productUrl: 'https://www.construplaza.com',
        latencyMs: 149,
      },
      epa: {
        storeId: 'epa',
        sku: 'EPA-44012',
        rawTitle: 'Interruptor termomagnetico 2 polos 40 amperios',
        priceCRC: 11890,
        unitLabel: 'c/u',
        inStock: true,
        productUrl: 'https://cr.epaenlinea.com',
        latencyMs: 218,
      },
      ellagar: {
        storeId: 'ellagar',
        sku: 'LG-19402',
        rawTitle: 'Breaker 2P 40 Amp enchufable',
        priceCRC: 12900,
        unitLabel: 'c/u',
        inStock: false,
        productUrl: 'https://www.ellagar.com',
        latencyMs: 412,
      },
    },
    bestStoreId: 'epa',
    bestPriceCRC: 11890,
    maxSavingsCRC: 1010,
    maxSavingsPercent: 7.8,
    storeCount: 3,
  },
  {
    groupId: 'grp-cemento-uso-general-50kg',
    normalizedTitle: 'Cemento Hidráulico Uso General UG-28 Saco 50 kg',
    category: 'Obra Gris / Cementos',
    isoSpecs: ['50 kg', 'UG-28', 'INTE C147'],
    brand: 'Cemex / Holcim',
    offers: {
      construplaza: {
        storeId: 'construplaza',
        sku: 'CP-00112',
        rawTitle: 'Cemento uso general 50 kg saco',
        priceCRC: 6350,
        unitLabel: 'saco 50 kg',
        inStock: true,
        productUrl: 'https://www.construplaza.com',
        latencyMs: 139,
      },
      epa: {
        storeId: 'epa',
        sku: 'EPA-00891',
        rawTitle: 'Cemento gris uso general 50kg',
        priceCRC: 6495,
        unitLabel: 'saco 50 kg',
        inStock: true,
        productUrl: 'https://cr.epaenlinea.com',
        latencyMs: 210,
      },
      ellagar: {
        storeId: 'ellagar',
        sku: 'LG-00415',
        rawTitle: 'Cemento uso general saco 50 kilogramos',
        priceCRC: 6290,
        unitLabel: 'saco 50 kg',
        inStock: true,
        productUrl: 'https://www.ellagar.com',
        latencyMs: 405,
      },
    },
    bestStoreId: 'ellagar',
    bestPriceCRC: 6290,
    maxSavingsCRC: 205,
    maxSavingsPercent: 3.2,
    storeCount: 3,
  },
  {
    groupId: 'grp-cable-thhn-12-100m',
    normalizedTitle: 'Cable Eléctrico THHN/THWN-2 Calibre 12 AWG Cobre Rollo 100 m',
    category: 'Electricidad / Conductores',
    isoSpecs: ['12 AWG', '3.31 mm²', '100 m', '600V'],
    brand: 'Phelps Dodge / Conducen',
    offers: {
      construplaza: {
        storeId: 'construplaza',
        sku: 'CP-77410',
        rawTitle: 'Cable THHN #12 AWG negro rollo 100 metros',
        priceCRC: 38900,
        unitLabel: 'rollo 100 m',
        inStock: true,
        productUrl: 'https://www.construplaza.com',
        latencyMs: 154,
      },
      ellagar: {
        storeId: 'ellagar',
        sku: 'LG-66210',
        rawTitle: 'Alambre electrico THHN calibre 12 100m',
        priceCRC: 37450,
        unitLabel: 'rollo 100 m',
        inStock: true,
        productUrl: 'https://www.ellagar.com',
        latencyMs: 419,
      },
    },
    bestStoreId: 'ellagar',
    bestPriceCRC: 37450,
    maxSavingsCRC: 1450,
    maxSavingsPercent: 3.7,
    storeCount: 2,
  },
];

export function formatCRC(amount: number): string {
  return `₡${Math.round(amount).toLocaleString('es-CR')}`;
}

export async function searchCatalog(
  params: SearchRequestParams
): Promise<UiSearchResponse> {
  if (window.electronAPI?.searchProducts) {
    return window.electronAPI.searchProducts(params);
  }

  const started = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 140));

  const q = params.query.trim().toLowerCase();
  let filtered = FALLBACK_CATALOG.filter((group) => {
    if (!q) return true;
    const haystack = [
      group.normalizedTitle,
      group.category,
      group.brand ?? '',
      ...group.isoSpecs,
      ...Object.values(group.offers).map(
        (o) => `${o?.rawTitle ?? ''} ${o?.sku ?? ''}`
      ),
    ]
      .join(' ')
      .toLowerCase();
    return q.split(/\s+/).every((token) => haystack.includes(token));
  });

  if (params.onlyMultiStore) {
    filtered = filtered.filter((g) => g.storeCount >= 2);
  }
  if (params.hideDispersionOutliers) {
    filtered = filtered.filter((g) => !g.dispersion?.detected);
  }

  return {
    query: params.query,
    totalGroups: filtered.length,
    multiStoreGroups: filtered.filter((g) => g.storeCount >= 2).length,
    elapsedMs: Math.max(10, Math.round(performance.now() - started)),
    groups: filtered,
    health: MOCK_HEALTH,
  };
}

export async function fetchStoreHealth(): Promise<StoreHealthStatus[]> {
  if (window.electronAPI?.getStoreHealth) {
    return window.electronAPI.getStoreHealth();
  }
  return MOCK_HEALTH;
}

export async function exportCsvFile(
  csvContent: string,
  filename: string
): Promise<{ saved: boolean; filePath?: string }> {
  if (window.electronAPI?.exportQuoteCsv) {
    return window.electronAPI.exportQuoteCsv(csvContent, filename);
  }

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { saved: true, filePath: filename };
}

export function openProductPage(url: string): void {
  if (window.electronAPI?.openExternalUrl) {
    void window.electronAPI.openExternalUrl(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}