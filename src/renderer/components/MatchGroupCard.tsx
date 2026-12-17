import React from 'react';
import type { ProductMatchGroup, StoreId } from '../../shared/ui-types';
import {
  STORES_META,
  STORE_ORDER,
  formatCRC,
  openProductPage,
} from '../services/bridge';
import {
  AlertTriangleIcon,
  CheckIcon,
  ExternalLinkIcon,
  PlusIcon,
} from './Icons';

interface MatchGroupCardProps {
  group: ProductMatchGroup;
  inQuote: boolean;
  selectedQuoteStoreId?: StoreId | 'optimal';
  onAddToQuote: (group: ProductMatchGroup, storeId?: StoreId | 'optimal') => void;
}

export const MatchGroupCard: React.FC<MatchGroupCardProps> = ({
  group,
  inQuote,
  selectedQuoteStoreId,
  onAddToQuote,
}) => {
  const bestStoreMeta = STORES_META[group.bestStoreId];

  return (
    <article
      className={`match-card ${group.dispersion?.detected ? 'has-dispersion' : ''}`}
    >
      <div className="match-card-top">
        <div className="match-title-block">
          <div className="match-category-row">
            <span className="category-tag">{group.category}</span>
            {group.brand && <span className="iso-pill">{group.brand}</span>}
            {group.isoSpecs.map((spec) => (
              <span key={spec} className="iso-pill">
                {spec}
              </span>
            ))}
          </div>
          <h3 className="match-title">{group.normalizedTitle}</h3>
        </div>
      </div>

      {group.dispersion?.detected && (
        <div className="dispersion-banner">
          <AlertTriangleIcon size={15} />
          <span>{group.dispersion.reason}</span>
        </div>
      )}

      <div className="stores-matrix">
        {STORE_ORDER.map((storeId) => {
          const meta = STORES_META[storeId];
          const offer = group.offers[storeId];

          if (!offer) {
            return (
              <div key={storeId} className="store-cell is-empty">
                <div className="store-cell-header">
                  <span
                    className="store-badge"
                    style={{
                      backgroundColor: meta.badgeBg,
                      color: meta.badgeText,
                    }}
                  >
                    {meta.shortName}
                  </span>
                </div>
                <div className="store-raw-title">
                  Sin coincidencia equivalente en catálogo
                </div>
                <div className="store-cell-footer">
                  <span className="store-unit tabular">—</span>
                </div>
              </div>
            );
          }

          const isBest = group.bestStoreId === storeId;

          return (
            <div
              key={storeId}
              className={`store-cell ${isBest ? 'is-best' : ''}`}
            >
              <div className="store-cell-header">
                <span
                  className="store-badge"
                  style={{
                    backgroundColor: meta.badgeBg,
                    color: meta.badgeText,
                  }}
                >
                  {meta.shortName}
                </span>

                <div style={{ display: 'flex', gap: '4px' }}>
                  {isBest && <span className="best-tag">Menor Precio</span>}
                  {offer.isDispersionOutlier && (
                    <span className="outlier-tag">Atípico</span>
                  )}
                </div>
              </div>

              <div className="store-body-row">
                {offer.imageUrl && (
                  <img
                    className="store-thumb"
                    src={offer.imageUrl}
                    alt={offer.rawTitle}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
                <div className="store-raw-title" title={offer.rawTitle}>
                  {offer.rawTitle}
                </div>
              </div>

              <div className="store-cell-footer">
                <div>
                  <span className="store-price tabular">
                    {formatCRC(offer.priceCRC)}
                  </span>
                  <span className="store-unit tabular">
                    {offer.unitLabel} · SKU {offer.sku}
                  </span>
                </div>

                <div className="store-actions">
                  <span
                    className={`stock-dot ${offer.inStock ? 'in' : 'out'}`}
                  >
                    {offer.inStock ? 'Disponible' : 'Agotado'}
                  </span>
                  <button
                    type="button"
                    className={`store-cotizar-btn ${inQuote && selectedQuoteStoreId === storeId ? 'selected' : ''}`}
                    onClick={() => onAddToQuote(group, storeId)}
                    title={`Cotizar específicamente con ${meta.name}`}
                  >
                    {inQuote && selectedQuoteStoreId === storeId ? '✓ Elegida' : '+ Cotizar'}
                  </button>
                  <button
                    type="button"
                    className="ext-link-btn"
                    onClick={() => openProductPage(offer.productUrl)}
                    title={`Abrir ficha en ${meta.name}`}
                  >
                    <ExternalLinkIcon size={13} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
};