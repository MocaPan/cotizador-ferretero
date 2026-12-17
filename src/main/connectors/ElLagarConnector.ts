import axios from 'axios';
import type { Product, StoreConnector, StoreId } from '../../shared/types';
import { DEFAULT_BROWSER_HEADERS, STORE_TIMEOUT_MS } from './httpClient';

interface ElLagarMarca {
  ID?: number;
  Nombre?: string;
}

interface ElLagarItem {
  ID?: string | number;
  Nombre?: string;
  Precio?: number;
  Marca?: ElLagarMarca | string | null;
  URLImagen?: string | null;
  UrlImagenMed?: string | null;
  Permite_Compra_Ecommerce?: boolean;
}

interface ElLagarSearchResponse {
  IsSuccessful?: boolean;
  Message?: string;
  Data?: {
    TotalItems?: number;
    PaginaItems?: ElLagarItem[];
  };
}

export class ElLagarConnector implements StoreConnector {
  readonly storeId: StoreId = 'ellagar';
  readonly storeName = 'El Lagar';
  readonly allowedDomains = ['ellagar.com', 'www.ellagar.com'] as const;

  private readonly endpointUrl =
    'https://www.ellagar.com/ECOMMERCE/API/Articulo/ObtenerArticulosPorNombre';
  private readonly storefrontUrl = 'https://www.ellagar.com/ecommerce';

  private async queryApi(
    articuloNombre: string,
    esPalabraClave: boolean,
    signal?: AbortSignal
  ): Promise<Product[]> {
    const response = await axios.post<ElLagarSearchResponse>(
      this.endpointUrl,
      {
        ArticuloNombre: articuloNombre,
        Filtros: null,
        Pagina: 1,
        TamanoPagina: 40,
        EsPalabraClave: esPalabraClave,
        Agrupacion_Id: 0,
      },
      {
        timeout: STORE_TIMEOUT_MS,
        signal,
        headers: {
          ...DEFAULT_BROWSER_HEADERS,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://www.ellagar.com',
          Referer: this.storefrontUrl,
        },
      }
    );

    if (!response.data?.IsSuccessful) {
      throw new Error(
        response.data?.Message || 'Respuesta no exitosa desde el catálogo de El Lagar.'
      );
    }

    const items = response.data?.Data?.PaginaItems ?? [];

    return items
      .filter((item) => item && typeof item.Nombre === 'string' && item.ID !== undefined)
      .map((item): Product => {
        const sku = String(item.ID).trim();
        const nombre = String(item.Nombre).trim();
        const precio = Math.round((Number(item.Precio) || 0) * 100) / 100;

        let marca: string | undefined;
        if (typeof item.Marca === 'string') {
          marca = item.Marca.trim() || undefined;
        } else if (item.Marca && typeof item.Marca.Nombre === 'string') {
          marca = item.Marca.Nombre.trim() || undefined;
        }

        return {
          tienda: this.storeId,
          nombre,
          sku,
          marca,
          precio,
          moneda: 'CRC',
          enlace: this.storefrontUrl,
          imagen: item.UrlImagenMed || item.URLImagen || undefined,
          disponible: Boolean(item.Permite_Compra_Ecommerce ?? true) && precio > 0,
          esExclusivo: true,
        };
      });
  }

  async search(query: string, signal?: AbortSignal): Promise<Product[]> {
    let products = await this.queryApi(query, false, signal);

    if (products.length === 0 && /\btubo\b/i.test(query)) {
      const tuberiaQuery = query.replace(/\btubo\b/gi, 'tuberia');
      products = await this.queryApi(tuberiaQuery, false, signal);
    }

    if (products.length === 0 && query.trim().includes(' ')) {
      products = await this.queryApi(query, true, signal);
    }

    return products;
  }
}