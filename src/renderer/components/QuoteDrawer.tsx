import React, { useMemo, useState } from 'react';
import type { QuoteItem, StoreId } from '../../shared/ui-types';
import {
  STORES_META,
  STORE_ORDER,
  exportCsvFile,
  formatCRC,
} from '../services/bridge';
import { ClipboardListIcon, DownloadIcon, TrashIcon } from './Icons';

interface QuoteDrawerProps {
  items: QuoteItem[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onUpdateQuantity: (groupId: string, delta: number) => void;
  onSetQuantity: (groupId: string, quantity: number) => void;
  onRemoveItem: (groupId: string) => void;
  onClearQuote: () => void;
}

const QtyInput: React.FC<{
  quantity: number;
  title: string;
  onCommit: (qty: number) => void;
}> = ({ quantity, title, onCommit }) => {
  const [draft, setDraft] = useState<string>(String(quantity));

  React.useEffect(() => {
    setDraft(String(quantity));
  }, [quantity]);

  const commit = () => {
    const parsed = parseInt(draft, 10);
    const safe = Number.isNaN(parsed) || parsed < 1 ? 1 : Math.min(9999, parsed);
    setDraft(String(safe));
    onCommit(safe);
  };

  return (
    <input
      type="number"
      min={1}
      max={9999}
      className="qty-input tabular"
      value={draft}
      aria-label={`Cantidad para ${title}`}
      title="Escribir cantidad directamente"
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const parsed = parseInt(raw, 10);
        if (!Number.isNaN(parsed) && parsed >= 1) {
          onCommit(Math.min(9999, parsed));
        }
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit();
          e.currentTarget.blur();
        }
      }}
    />
  );
};

export const QuoteDrawer: React.FC<QuoteDrawerProps> = ({
  items,
  collapsed,
  onToggleCollapse,
  onUpdateQuantity,
  onSetQuantity,
  onRemoveItem,
  onClearQuote,
}) => {
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const summary = useMemo(() => {
    let optimalTotal = 0;
    const singleStoreTotals: Record<StoreId, { total: number; missing: number }> = {
      construplaza: { total: 0, missing: 0 },
      epa: { total: 0, missing: 0 },
      ellagar: { total: 0, missing: 0 },
    };

    for (const item of items) {
      optimalTotal += item.group.bestPriceCRC * item.quantity;

      for (const storeId of STORE_ORDER) {
        const offer = item.group.offers[storeId];
        if (offer) {
          singleStoreTotals[storeId].total += offer.priceCRC * item.quantity;
        } else {
          singleStoreTotals[storeId].missing += 1;
        }
      }
    }

    const completeStoreTotals = STORE_ORDER.filter(
      (s) => singleStoreTotals[s].missing === 0 && singleStoreTotals[s].total > 0
    ).map((s) => singleStoreTotals[s].total);

    const highestCompleteStoreTotal =
      completeStoreTotals.length > 0
        ? Math.max(...completeStoreTotals)
        : optimalTotal;

    const netSavingsVsSingle = Math.max(
      0,
      highestCompleteStoreTotal - optimalTotal
    );

    return {
      optimalTotal,
      singleStoreTotals,
      netSavingsVsSingle,
    };
  }, [items]);

  const handleExportCsv = async () => {
    if (items.length === 0) return;

    const header = [
      'Producto Normalizado',
      'Categoria',
      'Cantidad',
      'Mejor Tienda',
      'Precio Unitario Optimo (CRC)',
      'Subtotal Optimo (CRC)',
      'Construplaza (CRC)',
      'EPA (CRC)',
      'El Lagar (CRC)',
    ].join(',');

    const rows = items.map((item) => {
      const g = item.group;
      const cp = g.offers.construplaza?.priceCRC ?? '';
      const epa = g.offers.epa?.priceCRC ?? '';
      const lg = g.offers.ellagar?.priceCRC ?? '';
      return [
        `"${g.normalizedTitle.replace(/"/g, '""')}"`,
        `"${g.category}"`,
        item.quantity,
        STORES_META[g.bestStoreId].shortName,
        g.bestPriceCRC,
        g.bestPriceCRC * item.quantity,
        cp,
        epa,
        lg,
      ].join(',');
    });

    const csv = [header, ...rows].join('\n');
    const stamp = new Date().toISOString().slice(0, 10);

    setExportProgress(12);
    const timer = window.setInterval(() => {
      setExportProgress((prev) => {
        if (prev === null || prev >= 92) return prev;
        const step = Math.floor(Math.random() * 14) + 7;
        return Math.min(92, prev + step);
      });
    }, 120);

    try {
      const res = await exportCsvFile(csv, `crr-cotizaciones-${stamp}.csv`);
      window.clearInterval(timer);
      if (res.saved) {
        setExportProgress(100);
        setExportStatus('Excel exportado');
        setTimeout(() => {
          setExportProgress(null);
          setExportStatus(null);
        }, 2000);
      } else {
        setExportProgress(null);
      }
    } catch {
      window.clearInterval(timer);
      setExportProgress(null);
    }
  };

  if (collapsed) {
    return (
      <aside className="quote-drawer collapsed">
        <button
          type="button"
          className="win-btn"
          onClick={onToggleCollapse}
          title="Expandir Boleta de Materiales"
          style={{ width: 38, height: 38, position: 'relative' }}
        >
          <ClipboardListIcon size={18} />
          {items.length > 0 && (
            <span
              className="quote-count-badge"
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                padding: '0 5px',
              }}
            >
              {items.length}
            </span>
          )}
        </button>
      </aside>
    );
  }

  return (
    <aside className="quote-drawer">
      <div className="quote-header">
        <div className="quote-title-group">
          <ClipboardListIcon size={16} />
          <h2 className="quote-title">Boleta de Materiales</h2>
          <span className="quote-count-badge">{items.length}</span>
        </div>

        <div style={{ display: 'flex', gap: '4px' }}>
          {items.length > 0 && (
            <button
              type="button"
              className="win-btn"
              onClick={onClearQuote}
              title="Vaciar boleta"
            >
              <TrashIcon size={14} />
            </button>
          )}
          <button
            type="button"
            className="win-btn"
            onClick={onToggleCollapse}
            title="Colapsar panel"
          >
            »
          </button>
        </div>
      </div>

      <div className="quote-list">
        {items.length === 0 ? (
          <div className="empty-state" style={{ padding: '48px 12px' }}>
            <p style={{ fontSize: '13px', margin: 0 }}>
              Agrega materiales desde el comparador para calcular la{' '}
              <strong>Compra Mixta Óptima</strong> entre tiendas.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const bestMeta = STORES_META[item.group.bestStoreId];
            const subtotal = item.group.bestPriceCRC * item.quantity;

            return (
              <div key={item.group.groupId} className="quote-item-card">
                <div className="quote-item-top">
                  <span className="quote-item-name">
                    {item.group.normalizedTitle}
                  </span>
                  <button
                    type="button"
                    className="win-btn"
                    onClick={() => onRemoveItem(item.group.groupId)}
                    title="Quitar ítem"
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>

                <div className="quote-item-bottom">
                  <div className="qty-stepper">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => onUpdateQuantity(item.group.groupId, -1)}
                    >
                      −
                    </button>
                    <QtyInput
                      quantity={item.quantity}
                      title={item.group.normalizedTitle}
                      onCommit={(val) => onSetQuantity(item.group.groupId, val)}
                    />
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => onUpdateQuantity(item.group.groupId, 1)}
                    >
                      +
                    </button>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '10.5px',
                        color: bestMeta.badgeText,
                      }}
                    >
                      {bestMeta.shortName} ·{' '}
                      {formatCRC(item.group.bestPriceCRC)}
                    </span>
                    <span
                      className="tabular"
                      style={{ fontWeight: 700, fontSize: '13px' }}
                    >
                      {formatCRC(subtotal)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="quote-footer">
        <div className="store-totals-breakdown">
          {STORE_ORDER.map((storeId) => {
            const meta = STORES_META[storeId];
            const stat = summary.singleStoreTotals[storeId];
            return (
              <div key={storeId} className="breakdown-row">
                <span>Solo {meta.shortName}</span>
                <span className="tabular">
                  {items.length === 0
                    ? '₡0'
                    : stat.missing > 0
                      ? `${formatCRC(stat.total)} (${stat.missing} falt.)`
                      : formatCRC(stat.total)}
                </span>
              </div>
            );
          })}

          <div className="breakdown-row optimal">
            <span>Compra Mixta Óptima</span>
            <span className="tabular">{formatCRC(summary.optimalTotal)}</span>
          </div>

          {summary.netSavingsVsSingle > 0 && (
            <div
              className="breakdown-row"
              style={{ color: 'var(--success)', fontWeight: 600, fontSize: '11.5px' }}
            >
              <span>Ahorro neto multi-tienda</span>
              <span className="tabular">
                -{formatCRC(summary.netSavingsVsSingle)}
              </span>
            </div>
          )}
        </div>

        {exportProgress !== null && (
          <div className="export-progress-wrap" aria-live="polite">
            <div className="export-progress-header">
              <span>{exportProgress < 100 ? 'Exportando Excel...' : 'Completado'}</span>
              <span className="tabular">{exportProgress}%</span>
            </div>
            <div className="export-progress-track">
              <div
                className="export-progress-fill"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          className="export-btn"
          disabled={items.length === 0 || (exportProgress !== null && exportProgress < 100)}
          onClick={handleExportCsv}
          title="Generar archivo Excel (.xlsx) con tabla de precios y compra mixta óptima"
        >
          <DownloadIcon size={15} />
          <span>{exportStatus ?? 'Exportar Cotización (Excel)'}</span>
        </button>
      </div>
    </aside>
  );
};