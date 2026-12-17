import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import * as path from 'node:path';
import { IPC_CHANNELS } from '../shared/ipc';
import type { SearchRequestParams, UiSearchResponse } from '../shared/ui-types';
import { ConstruplazaConnector } from './connectors/ConstruplazaConnector';
import { ElLagarConnector } from './connectors/ElLagarConnector';
import { EpaConnector } from './connectors/EpaConnector';
import { SearchOrchestrator } from './connectors/SearchOrchestrator';
import {
  adaptSearchResponse,
  getLatestStoreHealth,
} from './uiAdapter';

const ALLOWED_EXTERNAL_DOMAINS = [
  'construplaza.com',
  'epaenlinea.com',
  'ellagar.com',
];

let mainWindow: BrowserWindow | null = null;

const orchestrator = new SearchOrchestrator([
  new ConstruplazaConnector(),
  new EpaConnector(),
  new ElLagarConnector(),
]);

function isAllowedStoreUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_EXTERNAL_DOMAINS.some(
      (domain) =>
        parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    title: 'CRR Cotizaciones',
    width: 1380,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    frame: false,
    backgroundColor: '#f8fafc',
    icon: path.join(app.getAppPath(), 'logo.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const rendererIndexPath = path.join(__dirname, '../renderer/index.html');
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    void mainWindow.loadURL(devServerUrl);
    mainWindow.webContents.on('did-fail-load', () => {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          void mainWindow.loadURL(devServerUrl);
        }
      }, 800);
    });
  } else {
    void mainWindow.loadFile(rendererIndexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle(
    IPC_CHANNELS.CATALOG_SEARCH,
    async (_event, params: SearchRequestParams): Promise<UiSearchResponse> => {
      const cleanQuery = (params?.query ?? '').trim().slice(0, 120);
      if (!cleanQuery) {
        return {
          query: '',
          totalGroups: 0,
          multiStoreGroups: 0,
          elapsedMs: 0,
          groups: [],
          health: getLatestStoreHealth(),
        };
      }

      const started = performance.now();
      const rawResponse = await orchestrator.search(cleanQuery);
      const elapsedMs = performance.now() - started;

      return adaptSearchResponse(rawResponse, params, elapsedMs);
    }
  );

  ipcMain.handle(IPC_CHANNELS.CATALOG_HEALTH, () => {
    return getLatestStoreHealth();
  });

  ipcMain.handle(
    IPC_CHANNELS.QUOTE_EXPORT_CSV,
    async (
      _event,
      payload: { csvContent: string; defaultFilename: string }
    ) => {
      if (!mainWindow) return { saved: false };

      const baseName = path.basename(
        (payload.defaultFilename || 'crr-cotizaciones.xlsx').replace(/\.csv$/i, '.xlsx')
      );
      const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
        title: 'Exportar Cotización — CRR Cotizaciones',
        defaultPath: baseName,
        filters: [{ name: 'Libro de Excel (*.xlsx)', extensions: ['xlsx'] }],
      });

      if (canceled || !filePath) {
        return { saved: false };
      }

      const { default: ExcelJS } = await import('exceljs');
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'CRR Cotizaciones';
      workbook.created = new Date();
      const sheet = workbook.addWorksheet('Cotización', {
        views: [{ state: 'frozen', ySplit: 1 }],
      });

      const parseCsvLine = (line: string): string[] => {
        const cols: string[] = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i]!;
          if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
              cur += '"';
              i++;
            } else {
              inQuotes = !inQuotes;
            }
          } else if (ch === ',' && !inQuotes) {
            cols.push(cur);
            cur = '';
          } else {
            cur += ch;
          }
        }
        cols.push(cur);
        return cols;
      };

      const rawLines = (payload.csvContent || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (rawLines.length > 0) {
        const headers = parseCsvLine(rawLines[0]!);
        sheet.columns = headers.map((h, idx) => ({
          header: h,
          key: `col_${idx}`,
          width: idx === 0 ? 42 : idx === 1 ? 22 : 18,
        }));

        const headerRow = sheet.getRow(1);
        headerRow.height = 26;
        headerRow.eachCell((cell) => {
          cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0F172A' },
          };
          cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'medium', color: { argb: 'FFEA580C' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          };
        });

        for (let r = 1; r < rawLines.length; r++) {
          const vals = parseCsvLine(rawLines[r]!);
          const typedVals = vals.map((v, idx) => {
            if (idx >= 2 && v !== '' && /^-?\d+(?:\.\d+)?$/.test(v)) {
              return Number(v);
            }
            return v;
          });
          const row = sheet.addRow(typedVals);
          row.height = 22;
          const isEven = r % 2 === 0;
          row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            cell.font = { size: 10, color: { argb: 'FF0F172A' } };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: isEven ? 'FFF8FAFC' : 'FFFFFFFF' },
            };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
              bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
              left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
              right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            };
            if (colNumber >= 5 && typeof cell.value === 'number') {
              cell.numFmt = '₡#,##0';
              cell.alignment = { vertical: 'middle', horizontal: 'right' };
            } else if (colNumber === 3) {
              cell.alignment = { vertical: 'middle', horizontal: 'center' };
            } else {
              cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
            }
          });
        }

        sheet.autoFilter = {
          from: { row: 1, column: 1 },
          to: { row: rawLines.length, column: headers.length },
        };
      }

      await workbook.xlsx.writeFile(filePath);
      return { saved: true, filePath };
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.SHELL_OPEN_EXTERNAL,
    async (_event, url: string) => {
      if (isAllowedStoreUrl(url)) {
        await shell.openExternal(url);
      }
    }
  );

  ipcMain.on(
    IPC_CHANNELS.WINDOW_CONTROL,
    (_event, action: 'minimize' | 'maximize' | 'close') => {
      if (!mainWindow) return;
      if (action === 'minimize') mainWindow.minimize();
      if (action === 'maximize') {
        if (mainWindow.isMaximized()) mainWindow.unmaximize();
        else mainWindow.maximize();
      }
      if (action === 'close') mainWindow.close();
    }
  );
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createMainWindow();

  if (app.isPackaged) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('update-downloaded', () => {
      autoUpdater.quitAndInstall(false, true);
    });
    void autoUpdater.checkForUpdatesAndNotify();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});