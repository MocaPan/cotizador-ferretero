import axios from 'axios';
import type { Product, StoreConnector, StoreId } from '../../shared/types';
import { DEFAULT_BROWSER_HEADERS, STORE_TIMEOUT_MS } from './httpClient';

interface EpaSuggestProduct {
  id?: number | string;
  title?: string;
  handle?: string;
  url?: string;
  price?: string | number;
  price_min?: string | number;
  available?: boolean;
  vendor?: string;
  image?: string | null;
  featured_image?: {
    url?: string | null;
  } | null;
}

interface EpaSuggestResponse {
  resources?: {
    results?: {
      products?: EpaSuggestProduct[];
    };
  };
}

const COSTA_RICA_IVA_FACTOR = 1.13;

function buildEpaQueryVariants(query: string): string[] {
  const variants = new Set<string>([query.trim()]);
  if (/\blavatorio\b/i.test(query)) {
    variants.add(query.replace(/\blavatorio\b/gi, 'lavamanos').trim());
  }
  if (/\bcachera\b/i.test(query)) {
    variants.add(query.replace(/\bcachera\b/gi, 'grifo').trim());
  }
  if (/\bsifon\b/i.test(query)) {
    variants.add(query.replace(/\bsifon\b/gi, 'sifon lavamanos').trim());
  }
  return [...variants];
}

export class EpaConnector implements StoreConnector {
  readonly storeId: StoreId = 'epa';
  readonly storeName = 'EPA';
  readonly allowedDomains = ['epaenlinea.com', 'cr.epaenlinea.com'] as const;

  private readonly baseUrl = 'https://cr.epaenlinea.com';
  private readonly suggestEndpoint = 'https://cr.epaenlinea.com/es-cr/search/suggest.json';

  private mapProducts(products: EpaSuggestProduct[]): Product[] {
    return products
      .filter((item) => item && typeof item.title === 'string' && item.id !== undefined)
      .map((item): Product => {
        const sku = String(item.id).trim();
        const nombre = String(item.title).trim();
        const basePrice = Number(item.price ?? item.price_min ?? 0) || 0;
        const precio = Math.round(basePrice * COSTA_RICA_IVA_FACTOR * 100) / 100;

        const cleanedUrl = item.url ? (String(item.url).split('?')[0] ?? '').trim() : '';
        const rawPath =
          cleanedUrl ||
          (item.handle ? `/es-cr/products/${String(item.handle).trim()}` : '/es-cr');
        const enlace = new URL(rawPath, this.baseUrl).toString();

        const rawImage = item.image || item.featured_image?.url || undefined;
        const imagen =
          rawImage && rawImage.startsWith('//') ? `https:${rawImage}` : rawImage || undefined;

        const vendor = item.vendor ? String(item.vendor).trim() : '';
        const marca =
          vendor && vendor.toLowerCase() !== 'ferreteria epa' ? vendor : undefined;

        return {
          tienda: this.storeId,
          nombre,
          sku,
          marca,
          precio,
          moneda: 'CRC',
          enlace,
          imagen,
          disponible: Boolean(item.available ?? true) && precio > 0,
          esExclusivo: true,
        };
      });
  }

  private async fetchSingleQuery(q: string, signal?: AbortSignal): Promise<Product[]> {
    const response = await axios.get<EpaSuggestResponse>(this.suggestEndpoint, {
      params: {
        q,
        'resources[type]': 'product',
        'resources[limit]': 15,
      },
      timeout: STORE_TIMEOUT_MS,
      signal,
      headers: {
        ...DEFAULT_BROWSER_HEADERS,
        Accept: 'application/json',
        Referer: `${this.baseUrl}/es-cr`,
      },
    });

    return this.mapProducts(response.data?.resources?.results?.products ?? []);
  }

  async search(query: string, signal?: AbortSignal): Promise<Product[]> {
    const [primaryQuery, ...extraQueries] = buildEpaQueryVariants(query);
    if (!primaryQuery) return [];

    const primaryResults = await this.fetchSingleQuery(primaryQuery, signal);
    if (extraQueries.length === 0) {
      return primaryResults;
    }

    const extraBatches = await Promise.all(
      extraQueries.map((q) => this.fetchSingleQuery(q, signal).catch(() => [] as Product[]))
    );

    const bySku = new Map<string, Product>();
    for (const product of [...primaryResults, ...extraBatches.flat()]) {
      if (!bySku.has(product.sku)) {
        bySku.set(product.sku, product);
      }
    }

    return [...bySku.values()];
  }
}