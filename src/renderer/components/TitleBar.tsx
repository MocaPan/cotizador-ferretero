import React from 'react';
import type { StoreHealthStatus } from '../../shared/ui-types';
import { STORES_META, STORE_ORDER } from '../services/bridge';
import { LayersIcon } from './Icons';

interface TitleBarProps {
  health: StoreHealthStatus[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  health,
  theme,
  onToggleTheme,
}) => {
  const healthMap = new Map(health.map((h) => [h.storeId, h]));

  const handleWindowControl = (action: 'minimize' | 'maximize' | 'close') => {
    window.electronAPI?.windowControl(action);
  };

  return (
    <header className="titlebar">
      <div className="titlebar-brand">
        <span className="brand-mark">
          <LayersIcon size={14} />
        </span>
        <span>CRR COTIZACIONES</span>
      </div>

      <div className="titlebar-telemetry">
        <button
          type="button"
          className="win-btn"
          onClick={onToggleTheme}
          title={
            theme === 'light'
              ? 'Cambiar a Modo Noche'
              : 'Cambiar a Modo Claro'
          }
          style={{ width: 'auto', padding: '0 8px', fontSize: '12px', gap: '4px' }}
        >
          {theme === 'light' ? '🌙 Noche' : '☀️ Claro'}
        </button>

        {STORE_ORDER.map((storeId) => {
          const meta = STORES_META[storeId];
          const status = healthMap.get(storeId);
          const online = status?.online ?? true;
          const latency = status?.avgLatencyMs ?? 0;

          return (
            <div
              key={storeId}
              className="health-pill"
              title={
                online
                  ? `${meta.name}: Operativo (${latency} ms)`
                  : `${meta.name}: Sin conexión (${status?.errorMessage ?? 'Timeout'})`
              }
            >
              <span className={`health-dot ${online ? 'online' : 'offline'}`} />
              <span>{meta.shortName}</span>
              <span className="tabular" style={{ color: '#6b7280' }}>
                {online ? `${latency}ms` : 'OFF'}
              </span>
            </div>
          );
        })}

        {window.electronAPI && (
          <div className="window-controls">
            <button
              type="button"
              className="win-btn"
              onClick={() => handleWindowControl('minimize')}
              title="Minimizar"
            >
              ─
            </button>
            <button
              type="button"
              className="win-btn"
              onClick={() => handleWindowControl('maximize')}
              title="Maximizar"
            >
              □
            </button>
            <button
              type="button"
              className="win-btn close"
              onClick={() => handleWindowControl('close')}
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </header>
  );
};