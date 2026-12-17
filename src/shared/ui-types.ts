export type StoreId = 'construplaza' | 'epa' | 'ellagar';

export interface StoreMeta {
  id: StoreId;
  name: string;
  shortName: string;
  accentHex: string;
  badgeBg: string;
  badgeText: string;
}

export interface StoreOffer {
  storeId: StoreId;
  sku: string;
  rawTitle: string;
  priceCRC: number;
  unitLabel: string;
  inStock: boolean;
  productUrl: string;
  imageUrl?: string;
  latencyMs: number;
  isDispersionOutlier?: boolean;
}

export interface DispersionAlert {
  detected: boolean;
  ratio: number;
  minPriceCRC: number;
  maxPriceCRC: number;
  reason: string;
}

export interface ProductMatchGroup {
  groupId: string;
  normalizedTitle: string;
  category: string;
  isoSpecs: string[];
  brand?: string;
  offers: Partial<Record<StoreId, StoreOffer>>;
  bestStoreId: StoreId;
  bestPriceCRC: number;
  maxSavingsCRC: number;
  maxSavingsPercent: number;
  storeCount: number;
  dispersion?: DispersionAlert;
}

export interface StoreHealthStatus {
  storeId: StoreId;
  online: boolean;
  avgLatencyMs: number;
  lastCheckedIso: string;
  errorMessage?: string;
}

export interface SearchRequestParams {
  query: string;
  onlyMultiStore?: boolean;
  hideDispersionOutliers?: boolean;
}

export interface UiSearchResponse {
  query: string;
  totalGroups: number;
  multiStoreGroups: number;
  elapsedMs: number;
  groups: ProductMatchGroup[];
  health: StoreHealthStatus[];
}

export interface QuoteItem {
  group: ProductMatchGroup;
  quantity: number;
  selectedStoreId: StoreId | 'optimal';
}

export interface ElectronBridgeAPI {
  searchProducts: (params: SearchRequestParams) => Promise<UiSearchResponse>;
  getStoreHealth: () => Promise<StoreHealthStatus[]>;
  exportQuoteCsv: (
    csvContent: string,
    defaultFilename: string
  ) => Promise<{ saved: boolean; filePath?: string }>;
  openExternalUrl: (url: string) => Promise<void>;
  windowControl: (action: 'minimize' | 'maximize' | 'close') => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronBridgeAPI;
  }
}