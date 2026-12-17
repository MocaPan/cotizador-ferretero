export type StoreId = 'epa' | 'ellagar' | 'construplaza';

export interface Product {
  tienda: StoreId;
  nombre: string;
  sku: string;
  codigoFabricante?: string;
  marca?: string;
  medida?: string;
  unidad?: string;
  cantidadEmpaque?: number;
  precioUnitario?: number;
  precio: number;
  moneda: 'CRC' | 'USD';
  enlace: string;
  imagen?: string;
  disponible: boolean;
  esExclusivo: boolean;
}

export interface StoreSearchStatus {
  tienda: StoreId;
  nombreTienda: string;
  estado: 'ok' | 'timeout' | 'error';
  mensaje?: string;
  tiempoMs: number;
}

export interface StoreConnector {
  readonly storeId: StoreId;
  readonly storeName: string;
  readonly allowedDomains: readonly string[];
  search(query: string, signal?: AbortSignal): Promise<Product[]>;
}

export interface ComparisonGroup {
  id: string;
  nombreNormalizado: string;
  codigoFabricante?: string;
  marca?: string;
  medida?: string;
  unidad?: string;
  ofertas: Partial<Record<StoreId, Product>>;
  alternativas?: Partial<Record<StoreId, Product[]>>;
  presentacionesMixtas?: boolean;
  mejorPrecio: {
    tienda: StoreId;
    precio: number;
  };
  mejorPrecioUnitario?: {
    tienda: StoreId;
    precioUnitario: number;
    cantidadEmpaque: number;
    precioPaquete: number;
  };
  esExclusivo: boolean;
  tiendaUnica?: StoreId;
}

export interface SearchResponse {
  query: string;
  timestamp: string;
  fromCache: boolean;
  grupos: ComparisonGroup[];
  estadosTiendas: StoreSearchStatus[];
}