import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipc';
import type { ElectronBridgeAPI, SearchRequestParams } from '../shared/ui-types';

const electronAPI: ElectronBridgeAPI = {
  searchProducts: (params: SearchRequestParams) =>
    ipcRenderer.invoke(IPC_CHANNELS.CATALOG_SEARCH, params),

  getStoreHealth: () => ipcRenderer.invoke(IPC_CHANNELS.CATALOG_HEALTH),

  exportQuoteCsv: (csvContent: string, defaultFilename: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.QUOTE_EXPORT_CSV, {
      csvContent,
      defaultFilename,
    }),

  openExternalUrl: (url: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, url),

  windowControl: (action: 'minimize' | 'maximize' | 'close') =>
    ipcRenderer.send(IPC_CHANNELS.WINDOW_CONTROL, action),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);