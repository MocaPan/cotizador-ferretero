import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ProductMatchGroup,
  QuoteItem,
  StoreHealthStatus,
  StoreId,
  UiSearchResponse,
} from '../shared/ui-types';
import { MatchGroupCard } from './components/MatchGroupCard';
import { QuoteDrawer } from './components/QuoteDrawer';
import { SearchHeader } from './components/SearchHeader';
import { TitleBar } from './components/TitleBar';
import { fetchStoreHealth, searchCatalog } from './services/bridge';

const ENGINEERING_QUICK_PICKS = [
  { label: 'Tubería PVC 32 mm (1-1/4")', query: 'Tubo PVC 32 mm' },
  { label: 'Niples Hierro Galvanizado 1/2"', query: 'Niple hierro galvanizado 1/2' },
  { label: 'Breakers Termomagnéticos 40A', query: 'Breaker 2P 40A' },
  { label: 'Cemento Hidráulico 50 kg', query: 'Cemento 50 kg' },
  { label: 'Cable Eléctrico THHN #12', query: 'Cable THHN 12' },
];

const QUOTE_STORAGE_KEY = 'crr_quote_items_v1';
const RECENT_QUERIES_KEY = 'crr_recent_queries_v1';
const THEME_STORAGE_KEY = 'crr_theme_v1';
const DEFAULT_RECENT_QUERIES = [
  'Tubo PVC 32 mm',
  'Niple hierro galvanizado 1/2',
  'Breaker 2P 40A',
  'Cemento 50 kg',
  'Cable THHN 12',
];

function loadSavedQuote(): QuoteItem[] {
  try {
    const raw = window.localStorage.getItem(QUOTE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuoteItem[]) : [];
  } catch {
    return [];
  }
}

function loadRecentQueries(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_QUERIES_KEY);
    if (!raw) return DEFAULT_RECENT_QUERIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as string[])
      : DEFAULT_RECENT_QUERIES;
  } catch {
    return DEFAULT_RECENT_QUERIES;
  }
}

export const App: React.FC = () => {
  const [query, setQuery] = useState<string>('');
  const [onlyMultiStore, setOnlyMultiStore] = useState<boolean>(false);
  const [hideDispersionOutliers, setHideDispersionOutliers] =
    useState<boolean>(false);
  const [selectedStores, setSelectedStores] = useState<StoreId[]>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<UiSearchResponse | null>(null);
  const [health, setHealth] = useState<StoreHealthStatus[]>([]);

  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>(loadSavedQuote);
  const [recentQueries, setRecentQueries] = useState<string[]>(loadRecentQueries);
  const [drawerCollapsed, setDrawerCollapsed] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const PAGE_SIZE = 20;
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark'
        ? 'dark'
        : 'light';
    } catch {
      return 'light';
    }
  });
  const searchSeqRef = useRef(0);

  const runSearch = useCallback(
    async (
      customQuery?: string,
      customMulti?: boolean,
      customHideDispersion?: boolean
    ) => {
      const effectiveQuery = customQuery !== undefined ? customQuery : query;
      if (!effectiveQuery.trim()) {
        setResponse(null);
        return;
      }

      const seq = ++searchSeqRef.current;
      setLoading(true);
      const trimmed = effectiveQuery.trim();
      setRecentQueries((prev) => {
        const next = [
          trimmed,
          ...prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase()),
        ].slice(0, 6);
        try {
          window.localStorage.setItem(RECENT_QUERIES_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      try {
        const res = await searchCatalog({
          query: effectiveQuery,
          onlyMultiStore:
            customMulti !== undefined ? customMulti : onlyMultiStore,
          hideDispersionOutliers:
            customHideDispersion !== undefined
              ? customHideDispersion
              : hideDispersionOutliers,
        });
        if (seq !== searchSeqRef.current) return;
        setResponse(res);
        setCurrentPage(1);
        if (res.health?.length) {
          setHealth(res.health);
        }
      } finally {
        if (seq === searchSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [query, onlyMultiStore, hideDispersionOutliers]
  );

  useEffect(() => {
    void fetchStoreHealth().then(setHealth);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(quoteItems));
    } catch {
      // ignore storage quota errors
    }
  }, [quoteItems]);

  const handleToggleMultiStore = (checked: boolean) => {
    setOnlyMultiStore(checked);
    void runSearch(query, checked, hideDispersionOutliers);
  };

  const handleToggleHideDispersion = (checked: boolean) => {
    setHideDispersionOutliers(checked);
    void runSearch(query, onlyMultiStore, checked);
  };

  const handleAddToQuote = (
    group: ProductMatchGroup,
    storeId: StoreId | 'optimal' = 'optimal'
  ) => {
    setDrawerCollapsed(false);
    setQuoteItems((prev) => {
      const existing = prev.find((i) => i.group.groupId === group.groupId);
      if (existing) {
        return prev.map((i) =>
          i.group.groupId === group.groupId
            ? {
                ...i,
                selectedStoreId: storeId !== 'optimal' ? storeId : i.selectedStoreId,
                quantity: i.selectedStoreId === storeId || storeId === 'optimal' ? i.quantity + 1 : i.quantity,
              }
            : i
        );
      }
      return [...prev, { group, quantity: 1, selectedStoreId: storeId }];
    });
  };

  const handleToggleStoreFilter = (storeId: StoreId) => {
    setSelectedStores((prev) =>
      prev.includes(storeId)
        ? prev.filter((s) => s !== storeId)
        : [...prev, storeId]
    );
    setCurrentPage(1);
  };

  const handleUpdateQuantity = (groupId: string, delta: number) => {
    setQuoteItems((prev) =>
      prev
        .map((item) =>
          item.group.groupId === groupId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleSetQuantity = (groupId: string, quantity: number) => {
    const safeQty = Math.max(1, Math.min(9999, Math.floor(quantity) || 1));
    setQuoteItems((prev) =>
      prev.map((item) =>
        item.group.groupId === groupId ? { ...item, quantity: safeQty } : item
      )
    );
  };

  const handleRemoveItem = (groupId: string) => {
    setQuoteItems((prev) => prev.filter((i) => i.group.groupId !== groupId));
  };

  const quoteStoreByGroupId = useMemo(() => {
    const map = new Map<string, StoreId | 'optimal'>();
    for (const item of quoteItems) {
      map.set(item.group.groupId, item.selectedStoreId);
    }
    return map;
  }, [quoteItems]);

  const filteredGroups = useMemo(() => {
    const groups = response?.groups ?? [];
    if (selectedStores.length === 0) return groups;
    return groups.filter((g) =>
      selectedStores.some((s) => Boolean(g.offers[s]))
    );
  }, [response, selectedStores]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  const handleClearRecentQueries = () => {
    setRecentQueries(DEFAULT_RECENT_QUERIES);
    try {
      window.localStorage.removeItem(RECENT_QUERIES_KEY);
    } catch {
      // ignore storage quota errors
    }
  };

  return (
    <div className="app-shell">
      <TitleBar
        health={health}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
        }
      />

      <main
        className={`workspace-grid ${drawerCollapsed ? 'drawer-collapsed' : ''}`}
      >
        <section className="catalog-pane">
          <SearchHeader
            query={query}
            onQueryChange={setQuery}
            onSubmit={(override) => void runSearch(override)}
            recentQueries={recentQueries}
            onClearRecentQueries={handleClearRecentQueries}
            onlyMultiStore={onlyMultiStore}
            onToggleMultiStore={handleToggleMultiStore}
            hideDispersionOutliers={hideDispersionOutliers}
            onToggleHideDispersion={handleToggleHideDispersion}
            selectedStores={selectedStores}
            onToggleStoreFilter={handleToggleStoreFilter}
            loading={loading}
          />

          <div className="results-meta-bar">
            <span>
              {loading
                ? 'Consultando precios en Construplaza, EPA y El Lagar...'
                : response
                  ? `${response.totalGroups} grupos equivalentes (${response.multiStoreGroups} con cruce multi-tienda)`
                  : 'Listo para cotizar — busca un material o selecciona uno preestablecida.'}
            </span>
            {!loading && response && (
              <span className="tabular">
                Latencia consulta: {response.elapsedMs} ms
              </span>
            )}
          </div>

          <div className="results-feed">
            {loading ? (
              <>
                <div className="skeleton-card" />
                <div className="skeleton-card" />
                <div className="skeleton-card" />
              </>
            ) : response && filteredGroups.length > 0 ? (
              <>
                {filteredGroups
                  .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                  .map((group) => (
                    <MatchGroupCard
                      key={group.groupId}
                      group={group}
                      inQuote={quoteStoreByGroupId.has(group.groupId)}
                      selectedQuoteStoreId={quoteStoreByGroupId.get(group.groupId)}
                      onAddToQuote={handleAddToQuote}
                    />
                  ))}
                {filteredGroups.length > PAGE_SIZE && (
                  <div className="pagination-bar">
                    <button
                      type="button"
                      className="chip-btn"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      title="Ir a la página anterior de resultados"
                    >
                      ← Anterior
                    </button>
                    <span className="pagination-info tabular">
                      Página {currentPage} de{' '}
                      {Math.ceil(filteredGroups.length / PAGE_SIZE)} ({filteredGroups.length} grupos)
                    </span>
                    <button
                      type="button"
                      className="chip-btn"
                      disabled={
                        currentPage >= Math.ceil(filteredGroups.length / PAGE_SIZE)
                      }
                      onClick={() =>
                        setCurrentPage((p) =>
                          Math.min(
                            Math.ceil(filteredGroups.length / PAGE_SIZE),
                            p + 1
                          )
                        )
                      }
                      title="Ir a la página siguiente de resultados"
                    >
                      Siguiente →
                    </button>
                  </div>
                )}
              </>
            ) : !response ? (
              <div className="empty-state" style={{ maxWidth: 540 }}>
                <h3>CRR Cotizaciones — Comparador de Materiales</h3>
                <p style={{ marginBottom: 18 }}>
                  Compara precios en tiempo real entre <strong>Construplaza</strong>,{' '}
                  <strong>EPA</strong> y <strong>El Lagar</strong>, detecta el menor
                  costo por partida y calcula la compra mixta óptima para tu presupuesto.
                </p>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    justifyContent: 'center',
                  }}
                >
                  {ENGINEERING_QUICK_PICKS.map((item) => (
                    <button
                      key={item.query}
                      type="button"
                      className="chip-btn"
                      onClick={() => {
                        setQuery(item.query);
                        void runSearch(item.query);
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <h3>Sin coincidencias en catálogo</h3>
                <p>
                  Prueba buscando por medida en milímetros o pulgadas (ej.{' '}
                  <code>32 mm</code>, <code>1/2&quot;</code>) o desactiva los
                  filtros activos.
                </p>
              </div>
            )}
          </div>
        </section>

        <QuoteDrawer
          items={quoteItems}
          collapsed={drawerCollapsed}
          onToggleCollapse={() => setDrawerCollapsed((c) => !c)}
          onUpdateQuantity={handleUpdateQuantity}
          onSetQuantity={handleSetQuantity}
          onRemoveItem={handleRemoveItem}
          onClearQuote={() => setQuoteItems([])}
        />
      </main>
    </div>
  );
};

export default App;