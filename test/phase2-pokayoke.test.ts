import { describe, expect, it } from 'vitest';
import { ProductMatcher } from '../src/core/matcher/ProductMatcher';
import {
  expandUserQuery,
  SearchOrchestrator,
  type StoreConnector,
} from '../src/main/connectors/SearchOrchestrator';
import type { Product, StoreId } from '../src/shared/types';

function makeProduct(
  tienda: StoreId,
  nombre: string,
  precio: number,
  extra: Partial<Product> = {}
): Product {
  return {
    sku: `${tienda}-${Math.random().toString(36).slice(2, 8)}`,
    nombre,
    precio,
    tienda,
    disponible: true,
    moneda: 'CRC',
    enlace: 'https://example.com',
    esExclusivo: true,
    ...extra,
  };
}

describe('ProductMatcher - Reglas Poka-Yoke Ronda 3/4 y Parche 2000', () => {
  const matcher = new ProductMatcher();

  it('no cruza llave de paso metálica con llave de paso para poliducto', () => {
    const groups = matcher.groupProducts(
      [
        makeProduct('epa', 'Llave de paso 1/2"', 7550),
        makeProduct('construplaza', 'Llave de paso para poliducto 12 mm (1/2")', 1500),
      ],
      'llave de paso 1/2"'
    );
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);
  });

  it('no cruza llave de chorro plástica con llave de chorro cromada', () => {
    const groups = matcher.groupProducts(
      [
        makeProduct('epa', 'Llave de chorro plástica con conexión 1/2"', 750),
        makeProduct('construplaza', 'Llave chorro 1/2" con rosca cromada', 1500),
      ],
      'llave chorro 1/2'
    );
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);
  });

  it('no cruza clavos vendidos por peso (100 g) con clavos unitarios', () => {
    const groups = matcher.groupProducts(
      [
        makeProduct('epa', 'Clavo con cabeza 2" 100 g', 355),
        makeProduct('construplaza', 'Clavo de acero 2.7 mm x 2" (50 mm) Bar', 17),
      ],
      'clavo acero 2"'
    );
    expect(groups).toHaveLength(2);
  });

  it('no cruza adaptador PVC simple con adaptador PVC con inserto metálico', () => {
    const groups = matcher.groupProducts(
      [
        makeProduct('ellagar', 'Adaptador Hembra Pvc 12 mm - 1/2" Inserto Metalico', 4700),
        makeProduct('construplaza', 'Adaptador potable hembra PVC · SCH40, 12 mm (1/2")', 180),
      ],
      'adaptador hembra pvc 1/2"'
    );
    expect(groups).toHaveLength(2);
  });

  it('no cruza bombillo LED estándar con bombillo con sensor de movimiento ni reflector RGB', () => {
    const bulbGroups = matcher.groupProducts(
      [
        makeProduct('epa', 'Bombillo led con sensor de movimiento luz fría 9 W E27', 4995),
        makeProduct('construplaza', 'Bombillo LED dimeable E27 A60 9W 3000K luz calida Prime', 1300),
      ],
      'bombillo led 9w e27'
    );
    expect(bulbGroups).toHaveLength(2);

    const floodGroups = matcher.groupProducts(
      [
        makeProduct('epa', 'Reflector negro exterior led 50 W luz cálida General Lighting', 8995),
        makeProduct('ellagar', 'Reflector Led 50W Rgb', 21900),
      ],
      'reflector led 50w'
    );
    expect(floodGroups).toHaveLength(2);
  });

  it('no cruza herramienta individual con juego/set', () => {
    const groups = matcher.groupProducts(
      [
        makeProduct('epa', 'Juego alicate 8" y pinza de corte 6" Stanley', 13695),
        makeProduct('construplaza', 'Alicate de corte diagonal 203 mm (8") Pro Stanley', 9700),
      ],
      'alicate 8 pulgadas'
    );
    expect(groups).toHaveLength(2);
  });

  it('no cruza tubo conduit Biex 1/2" con tubo de aluminio para cortinero 1/2"', () => {
    const groups = matcher.groupProducts(
      [
        makeProduct('epa', 'Tubo Biex 1/2" UL', 1150),
        makeProduct('construplaza', 'Tubo de aluminio para cortinero 1/2"', 2850),
      ],
      'tubo 1/2'
    );
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);
  });

  it('no cruza chaleco reflectivo estándar con chaleco reflectivo de tiras', () => {
    const groups = matcher.groupProducts(
      [
        makeProduct('epa', 'Chaleco reflectivo verde limón', 1300),
        makeProduct('ellagar', 'Chaleco reflectivo de tiras', 4695),
      ],
      'chaleco reflectivo'
    );
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);
  });

  it('deduplica tokens repetidos al expandir tiquismos compuestos', () => {
    expect(expandUserQuery('perra llave')).toBe('llave tubo');
    expect(expandUserQuery('llave perra')).toBe('llave tubo');
    expect(expandUserQuery('playo alicate')).toBe('alicate universal');
    expect(expandUserQuery('codo 1/2 x 1/2')).toBe('codo 1/2 x 1/2');
  });
});

describe('SearchOrchestrator - Telemetría, Caché TTL y Aislamiento de Fallos', () => {
  it('reporta estadosTiendas, aísla fallos de una tienda y sirve desde caché en la segunda búsqueda', async () => {
    let callsEpa = 0;
    const epaMock: StoreConnector = {
      tienda: 'epa',
      async search() {
        callsEpa++;
        return [makeProduct('epa', 'Candado arco 40 mm 110-40 Yale', 4995)];
      },
    };
    const lagarFailMock: StoreConnector = {
      tienda: 'ellagar',
      async search() {
        throw new Error('Timeout simulado');
      },
    };
    const construplazaMock: StoreConnector = {
      tienda: 'construplaza',
      async search() {
        return {
          productos: [makeProduct('construplaza', 'Candado 40 mm Yale 110-40', 5000)],
          estado: {
            tienda: 'construplaza',
            nombreTienda: 'Construplaza',
            estado: 'ok',
            tiempoMs: 120,
          },
        };
      },
    };

    const orchestrator = new SearchOrchestrator([epaMock, lagarFailMock, construplazaMock]);

    const first = await orchestrator.search('110-40');
    expect(first.fromCache).toBe(false);
    expect(first.estadosTiendas).toHaveLength(3);
    expect(first.estadosTiendas.find((s) => s.tienda === 'epa')?.estado).toBe('ok');
    expect(first.estadosTiendas.find((s) => s.tienda === 'ellagar')?.estado).toBe('error');
    expect(first.estadosTiendas.find((s) => s.tienda === 'construplaza')?.estado).toBe('ok');
    expect(first.grupos).toHaveLength(1);
    expect(first.grupos[0]?.esExclusivo).toBe(false);

    const second = await orchestrator.search('110-40');
    expect(second.fromCache).toBe(true);
    expect(callsEpa).toBe(1);
  });
});