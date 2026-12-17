import React, { useEffect, useRef, useState } from 'react';
import type { StoreId } from '../../shared/ui-types';
import { STORES_META, STORE_ORDER } from '../services/bridge';
import { SearchIcon, XIcon } from './Icons';

interface SearchHeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (overrideQuery?: string) => void;
  recentQueries: string[];
  onClearRecentQueries: () => void;
  onlyMultiStore: boolean;
  onToggleMultiStore: (checked: boolean) => void;
  hideDispersionOutliers: boolean;
  onToggleHideDispersion: (checked: boolean) => void;
  selectedStores: StoreId[];
  onToggleStoreFilter: (storeId: StoreId) => void;
  loading: boolean;
}

const PRESET_QUERIES = [
  'Tubo PVC 32 mm',
  'Niple hierro galvanizado 1/2',
  'Breaker 2P 40A',
  'Cemento 50 kg',
  'Cable THHN 12',
];

export const SearchHeader: React.FC<SearchHeaderProps> = ({
  query,
  onQueryChange,
  onSubmit,
  recentQueries,
  onClearRecentQueries,
  onlyMultiStore,
  onToggleMultiStore,
  hideDispersionOutliers,
  onToggleHideDispersion,
  selectedStores,
  onToggleStoreFilter,
  loading,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (!filtersOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (filtersRef.current && !filtersRef.current.contains(e.target as Node)) {
        setFiltersOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [filtersOpen]);
  const activeFilterCount =
    selectedStores.length +
    (onlyMultiStore ? 1 : 0) +
    (hideDispersionOutliers ? 1 : 0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (
        e.key === 'Escape' &&
        document.activeElement === inputRef.current
      ) {
        onQueryChange('');
        onSubmit('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onQueryChange, onSubmit]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <section className="search-header">
      <form className="search-row" onSubmit={handleFormSubmit}>
        <div className="search-input-wrap">
          <SearchIcon size={17} className="search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Buscar material, medida ISO/pulgadas, SKU o tiquismo (ej. tubo PVC 1-1/4, breaker 40A)..."
          />
          {query && (
            <button
              type="button"
              className="clear-btn"
              onClick={() => {
                onQueryChange('');
                onSubmit('');
                inputRef.current?.focus();
              }}
              title="Limpiar búsqueda (Esc)"
            >
              <XIcon size={14} />
            </button>
          )}
          <span className="kbd-hint">Ctrl K</span>
        </div>

        <button
          type="submit"
          className="search-submit-btn"
          disabled={loading}
          title="Buscar y comparar precios en Construplaza, EPA y El Lagar"
        >
          {loading ? 'Consultando...' : 'Consultar Precios'}
        </button>
      </form>

      <div className="filters-bar">
        <div className="quick-chips">
          {recentQueries.map((preset) => (
            <button
              key={preset}
              type="button"
              className="chip-btn"
              title={`Buscar "${preset}" en las 3 ferreterías`}
              onClick={() => {
                onQueryChange(preset);
                onSubmit(preset);
              }}
            >
              {preset}
            </button>
          ))}
          <button
            type="button"
            className="chip-btn"
            onClick={onClearRecentQueries}
            title="Restablecer y borrar búsquedas recientes"
            style={{ opacity: 0.75 }}
          >
            Limpiar historial
          </button>
        </div>

        <div className="filters-dropdown-wrap" ref={filtersRef}>
          <button
            type="button"
            className={`filters-toggle-btn ${filtersOpen || activeFilterCount > 0 ? 'active' : ''}`}
            onClick={() => setFiltersOpen((o) => !o)}
            title="Mostrar u ocultar filtros de tienda y resultados"
          >
            Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''} {filtersOpen ? '▲' : '▼'}
          </button>

          {filtersOpen && (
            <div className="filters-dropdown-panel">
              <div className="filters-section-label">Tiendas</div>
              <div className="quick-chips">
                {STORE_ORDER.map((storeId) => {
                  const active = selectedStores.includes(storeId);
                  return (
                    <button
                      key={storeId}
                      type="button"
                      className={`chip-btn ${active ? 'active' : ''}`}
                      onClick={() => onToggleStoreFilter(storeId)}
                      title={`Mostrar resultados que incluyan ${STORES_META[storeId].name} (sin excluir cruces multi-tienda)`}
                    >
                      {STORES_META[storeId].shortName}
                    </button>
                  );
                })}
              </div>
              <div className="filters-section-label" style={{ marginTop: 10 }}>
                Opciones
              </div>
              <div className="toggle-group" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={onlyMultiStore}
                    onChange={(e) => onToggleMultiStore(e.target.checked)}
                  />
                  <span>Solo cruces multi-tienda (≥2)</span>
                </label>

                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={hideDispersionOutliers}
                    onChange={(e) => onToggleHideDispersion(e.target.checked)}
                  />
                  <span>Ocultar dispersión atípica</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};