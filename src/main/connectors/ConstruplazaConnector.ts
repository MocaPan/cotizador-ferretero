import axios from 'axios';
import type { Product, StoreConnector, StoreId } from '../../shared/types';
import { DEFAULT_BROWSER_HEADERS, STORE_TIMEOUT_MS } from './httpClient';

interface ConstruplazaAlgoliaHit {
  Articulo?: string | number;
  Descripcion?: string;
  Precio?: number;
  PrecioDescuento?: number;
  Marca?: string;
  Unidad?: string;
  CodBarras?: string;
  Categoria?: string;
  Image?: string;
}

interface AlgoliaQueryResponse {
  hits?: ConstruplazaAlgoliaHit[];
}

function encodeSegment(text: string): string {
  return encodeURIComponent(text).replace(/%2D/gi, '-');
}

function slugDescripcion(text: string): string {
  if (!text) return '';
  let s = text;
  const charsToRemove = ['%', '.', '/', '"', '(', ')', '*', '#', '+', ':', '&', '\\', '?', '<', '>'];
  for (const ch of charsToRemove) {
    s = s.split(ch).join('');
  }
  s = s.split('-').join(' ').trim().replace(/ /g, '-').toLowerCase();
  return encodeSegment(s);
}

function slugRuta(text: string): string {
  const s = (text || '').trim().split('/').join('-').replace(/\s+/g, '-').toLowerCase();
  return encodeSegment(s);
}

function buildProductUrl(categoria: string | undefined, descripcion: string): string {
  const parts = (categoria || '').split('>');
  const depto = (parts[0] || 'general').trim();
  const cat = (parts[1] || 'general').trim();
  return `https://www.construplaza.com/materiales/${slugRuta(depto)}/${slugRuta(cat)}/${slugDescripcion(descripcion)}`;
}

export class ConstruplazaConnector implements StoreConnector {
  readonly storeId: StoreId = 'construplaza';
  readonly storeName = 'Construplaza';
  readonly allowedDomains = ['construplaza.com', 'www.construplaza.com'] as const;

  private readonly algoliaUrl = 'https://mucjnsqczh-dsn.algolia.net/1/indexes/Products/query';
  private readonly appId = 'MUCJNSQCZH';
  private readonly apiKey = 'e687b4ecc95c01f5b644e97a1dfda309';

  async search(query: string, signal?: AbortSignal): Promise<Product[]> {
    const response = await axios.post<AlgoliaQueryResponse>(
      this.algoliaUrl,
      {
        query,
        hitsPerPage: 40,
      },
      {
        timeout: STORE_TIMEOUT_MS,
        signal,
        headers: {
          ...DEFAULT_BROWSER_HEADERS,
          'X-Algolia-Application-Id': this.appId,
          'X-Algolia-API-Key': this.apiKey,
          'Content-Type': 'application/json',
        },
      }
    );

    const hits = response.data?.hits ?? [];

    return hits
      .filter((hit) => hit && typeof hit.Descripcion === 'string' && hit.Articulo !== undefined)
      .map((hit): Product => {
        const sku = String(hit.Articulo).trim();
        const descripcion = String(hit.Descripcion).trim();
        const rawPrice = Number(hit.PrecioDescuento ?? hit.Precio ?? 0);
        const precio = Math.round(rawPrice * 100) / 100;
        const codBarras = hit.CodBarras ? String(hit.CodBarras).trim() : '';

        return {
          tienda: this.storeId,
          nombre: descripcion,
          sku,
          codigoFabricante: codBarras || undefined,
          marca: hit.Marca ? String(hit.Marca).trim() : undefined,
          unidad: hit.Unidad ? String(hit.Unidad).trim().toLowerCase() : undefined,
          precio,
          moneda: 'CRC',
          enlace: buildProductUrl(hit.Categoria, descripcion),
          imagen: hit.Image ? String(hit.Image).trim() : undefined,
          disponible: precio > 0,
          esExclusivo: true,
        };
      });
  }
}