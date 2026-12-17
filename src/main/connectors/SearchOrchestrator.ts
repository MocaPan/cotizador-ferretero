import type { Product, SearchResponse, StoreId, StoreSearchStatus } from '../../shared/types';
import { SearchCache } from '../../core/cache/SearchCache';
import { ProductMatcher } from '../../core/matcher/ProductMatcher';
import { normalizeFractionsInText, stripAccents } from '../../core/normalizer/productNormalizer';

export interface StoreConnector {
  readonly tienda?: StoreId;
  readonly storeId?: StoreId;
  search(query: string): Promise<unknown>;
}

const STORE_LABELS: Record<StoreId, string> = {
  epa: 'EPA',
  ellagar: 'El Lagar',
  construplaza: 'Construplaza',
};

const CR_HARDWARE_SYNONYMS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bplayos?\b/gi, 'alicate universal'],
  [/\bperras?\b/gi, 'llave tubo'],
  [/\blagartos?(?:\s+herramienta)?\b/gi, 'alicate presion'],
  [/\btacos?\s+fisher\b/gi, 'expander'],
  [/\btarugos?\b/gi, 'expander'],
  [/\bspander\b/gi, 'expander'],
  [/\bmechas?\b/gi, 'broca'],
  [/\bcarretillas?\b/gi, 'carretillo'],
  [/\bbrequers?\b/gi, 'breaker'],
  [/\bapagador(?:es)?\b/gi, 'interruptor'],
  [/\bprensa\s+sargento\b/gi, 'sargento'],
  [/\btirros?\b/gi, 'masking tape'],
  [/\bmasking\s+tape\b/gi, '__MASKING_TAPE__'],
  [/\btape(?:\s+electrico|\s+aislante)?\b/gi, 'cinta aislante'],
  [/__MASKING_TAPE__/g, 'masking tape'],
  [/^metro\s+(\d+\s*m)/i, 'cinta metrica $1'],
  [/\bperlin(?:es)?\b/gi, 'tubo estructural'],
  [/\bguaipe\b/gi, 'estopa'],
  [/\bmacana\b/gi, 'barra excavadora'],
  [/\bfrotacho\b/gi, 'llana'],
  [/\bllana\s+lisa\b/gi, 'llana'],
  [/\bcachera\b/gi, 'grifo'],
  [/\bgypson\b/gi, 'gypsum'],
];

export function expandUserQuery(rawQuery: string): string {
  let q = normalizeFractionsInText(rawQuery)
    .replace(/\s*\+\s*pro(?:\s+garden)?\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of CR_HARDWARE_SYNONYMS) {
    q = q.replace(pattern, replacement);
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const seenWords = new Set<string>();
  const dedupedTokens: string[] = [];

  for (const token of tokens) {
    const normToken = stripAccents(token).toLowerCase();
    if (/^[a-z]{3,}$/.test(normToken)) {
      if (seenWords.has(normToken)) continue;
      seenWords.add(normToken);
    }
    dedupedTokens.push(token);
  }

  return dedupedTokens.join(' ');
}

function inferStoreId(connector: StoreConnector, products: readonly Product[]): StoreId {
  const explicit = connector.tienda ?? connector.storeId ?? products[0]?.tienda;
  if (explicit === 'epa' || explicit === 'ellagar' || explicit === 'construplaza') {
    return explicit;
  }
  const ctorName = (connector.constructor?.name ?? '').toLowerCase();
  if (ctorName.includes('lagar')) return 'ellagar';
  if (ctorName.includes('construplaza')) return 'construplaza';
  return 'epa';
}

function extractProductsFromSingleResult(res: unknown): Product[] {
  if (Array.isArray(res)) {
    return res as Product[];
  }
  if (!res || typeof res !== 'object') return [];
  for (const val of Object.values(res)) {
    if (Array.isArray(val)) {
      return val as Product[];
    }
  }
  return [];
}

function extractStatusFromSingleResult(
  res: unknown,
  fallbackStore: StoreId,
  elapsedMs: number
): StoreSearchStatus {
  const defaultStatus: StoreSearchStatus = {
    tienda: fallbackStore,
    nombreTienda: STORE_LABELS[fallbackStore],
    estado: 'ok',
    tiempoMs: elapsedMs,
  };

  if (!res || typeof res !== 'object' || Array.isArray(res)) {
    return defaultStatus;
  }

  const candidates: Record<string, unknown>[] = [res as Record<string, unknown>];
  for (const val of Object.values(res)) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      candidates.push(val as Record<string, unknown>);
    }
  }

  for (const obj of candidates) {
    const rawStore = (obj.tienda ?? obj.store ?? obj.storeId) as StoreId | undefined;
    const tienda: StoreId =
      rawStore === 'epa' || rawStore === 'ellagar' || rawStore === 'construplaza'
        ? rawStore
        : fallbackStore;

    const rawEstado = obj.estado ?? obj.status;
    const rawOk = obj.ok ?? obj.success;

    if (rawEstado === 'ok' || rawEstado === 'error' || rawEstado === 'timeout') {
      const rawTime = obj.tiempoMs ?? obj.durationMs ?? obj.latencyMs;
      return {
        tienda,
        nombreTienda:
          typeof obj.nombreTienda === 'string' ? obj.nombreTienda : STORE_LABELS[tienda],
        estado: rawEstado,
        tiempoMs: typeof rawTime === 'number' ? rawTime : elapsedMs,
        mensaje: typeof obj.mensaje === 'string' ? obj.mensaje : undefined,
      };
    }

    if (typeof rawOk === 'boolean') {
      const rawTime = obj.tiempoMs ?? obj.durationMs ?? obj.latencyMs;
      return {
        tienda,
        nombreTienda:
          typeof obj.nombreTienda === 'string' ? obj.nombreTienda : STORE_LABELS[tienda],
        estado: rawOk ? 'ok' : 'error',
        tiempoMs: typeof rawTime === 'number' ? rawTime : elapsedMs,
        mensaje: typeof obj.error === 'string' ? obj.error : undefined,
      };
    }
  }

  return defaultStatus;
}

function cloneProductMap(
  ofertas: Partial<Record<StoreId, Product>>
): Partial<Record<StoreId, Product>> {
  const copy: Partial<Record<StoreId, Product>> = {};
  for (const [store, prod] of Object.entries(ofertas) as Array<[StoreId, Product | undefined]>) {
    if (prod) {
      copy[store] = { ...prod };
    }
  }
  return copy;
}

function cloneAlternativesMap(
  alternativas?: Partial<Record<StoreId, Product[]>>
): Partial<Record<StoreId, Product[]>> | undefined {
  if (!alternativas) return undefined;
  const copy: Partial<Record<StoreId, Product[]>> = {};
  for (const [store, list] of Object.entries(alternativas) as Array<
    [StoreId, Product[] | undefined]
  >) {
    if (list) {
      copy[store] = list.map((p) => ({ ...p }));
    }
  }
  return copy;
}

function cloneResponse(response: SearchResponse, fromCache: boolean): SearchResponse {
  return {
    ...response,
    fromCache,
    grupos: response.grupos.map((g) => ({
      ...g,
      ofertas: cloneProductMap(g.ofertas),
      alternativas: cloneAlternativesMap(g.alternativas),
      mejorPrecio: { ...g.mejorPrecio },
      mejorPrecioUnitario: g.mejorPrecioUnitario ? { ...g.mejorPrecioUnitario } : undefined,
    })),
    estadosTiendas: response.estadosTiendas.map((s) => ({ ...s })),
  };
}

export class SearchOrchestrator {
  private readonly connectors: readonly StoreConnector[];
  private readonly cache: SearchCache<SearchResponse>;
  private readonly matcher: ProductMatcher;
  private readonly inFlight = new Map<string, Promise<SearchResponse>>();

  constructor(
    connectors: readonly StoreConnector[],
    cache: SearchCache<SearchResponse> = new SearchCache<SearchResponse>(),
    matcher: ProductMatcher = new ProductMatcher()
  ) {
    this.connectors = connectors;
    this.cache = cache;
    this.matcher = matcher;
  }

  private async executeAcrossStores(query: string): Promise<{
    products: Product[];
    statuses: StoreSearchStatus[];
  }> {
    const settled = await Promise.all(
      this.connectors.map(async (connector) => {
        const start = Date.now();
        try {
          const raw = await connector.search(query);
          const elapsed = Date.now() - start;
          const products = extractProductsFromSingleResult(raw);
          const storeId = inferStoreId(connector, products);
          const status = extractStatusFromSingleResult(raw, storeId, elapsed);
          return { products, status };
        } catch (err) {
          const elapsed = Date.now() - start;
          const storeId = inferStoreId(connector, []);
          const status: StoreSearchStatus = {
            tienda: storeId,
            nombreTienda: STORE_LABELS[storeId],
            estado: 'error',
            tiempoMs: elapsed,
            mensaje: err instanceof Error ? err.message : 'Error de conexión con la tienda',
          };
          return { products: [] as Product[], status };
        }
      })
    );

    return {
      products: settled.flatMap((s) => s.products),
      statuses: settled.map((s) => s.status),
    };
  }

  async search(rawQuery: string): Promise<SearchResponse> {
    const cleanQuery = expandUserQuery(rawQuery);
    if (!cleanQuery) {
      return {
        query: '',
        timestamp: new Date().toISOString(),
        fromCache: false,
        grupos: [],
        estadosTiendas: [],
      };
    }

    const cacheKey = stripAccents(cleanQuery).toLowerCase();
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cloneResponse(cached, true);
    }

    const existingFlight = this.inFlight.get(cacheKey);
    if (existingFlight) {
      const sharedResponse = await existingFlight;
      return cloneResponse(sharedResponse, true);
    }

    const executionPromise = (async (): Promise<SearchResponse> => {
      let { products: allProducts, statuses } = await this.executeAcrossStores(cleanQuery);

      const words = cleanQuery.split(' ').filter((w) => w.length >= 3);
      if (allProducts.length === 0 && words.length > 1) {
        const fallbackQuery = words[0]!;
        const fallback = await this.executeAcrossStores(fallbackQuery);
        if (fallback.products.length > 0) {
          allProducts = fallback.products;
          statuses = fallback.statuses;
        }
      }

      const grupos = this.matcher.groupProducts(allProducts, cleanQuery);

      const response: SearchResponse = {
        query: cleanQuery,
        timestamp: new Date().toISOString(),
        fromCache: false,
        grupos,
        estadosTiendas: statuses,
      };

      // Cachear respuestas cuando al menos una tienda respondió OK y hay resultados
      const hasSuccessfulStore = statuses.some((s) => s.estado === 'ok');
      if (hasSuccessfulStore && grupos.length > 0) {
        this.cache.set(cacheKey, cloneResponse(response, false));
      }

      return response;
    })();

    this.inFlight.set(cacheKey, executionPromise);
    try {
      return await executionPromise;
    } finally {
      this.inFlight.delete(cacheKey);
    }
  }

  clearCache(): void {
    this.cache.clear();
  }
}