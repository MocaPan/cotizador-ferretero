import type { ComparisonGroup, SearchResponse } from './types';

export const IPC_CHANNELS = {
  CATALOG_SEARCH: 'catalog:search',
  CATALOG_HEALTH: 'catalog:health',
  QUOTE_EXPORT_CSV: 'quote:export-csv',
  SHELL_OPEN_EXTERNAL: 'shell:open-external',
  WINDOW_CONTROL: 'window:control',
} as const;

export interface ExportQuotationPayload {
  format: 'xlsx' | 'csv';
  items: ComparisonGroup[];
}

export interface ExportQuotationResult {
  success: boolean;
  filePath?: string;
  canceled?: boolean;
  error?: string;
}

export interface ElectronApi {
  searchProducts: (query: string) => Promise<SearchResponse>;
  openExternalUrl: (url: string) => Promise<{ allowed: boolean; error?: string }>;
  exportQuotation: (payload: ExportQuotationPayload) => Promise<ExportQuotationResult>;
}

declare global {
  interface Window {
    cotizadorApi: ElectronApi;
  }
}

