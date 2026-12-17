import { describe, expect, it } from 'vitest';
import { ProductMatcher } from '../src/core/matcher/ProductMatcher';
import type { Product, StoreId } from '../src/shared/types';

function item(tienda: StoreId, nombre: string, precio: number): Product {
  return {
    sku: `${tienda}-${Math.random().toString(36).slice(2, 8)}`,
    nombre,
    precio,
    tienda,
    disponible: true,
    moneda: 'CRC',
    enlace: 'https://example.com',
    esExclusivo: true,
  };
}

describe('Regresión Auditoría 500 Pruebas (27 hallazgos)', () => {
  const matcher = new ProductMatcher();

  const shouldSeparate: Array<[string, string, string]> = [
    ['#160', 'Bisagra 3" dorada', 'Bisagra 3" negra mate'],
    ['#171', 'Breaker 1 polo 20A', 'Breaker 2 polos 20A'],
    ['#172', 'Breaker 1 polo 15A', 'Breaker 1 polo 20A'],
    ['#173', 'Breaker 2 polos 30A', 'Breaker 2 polos 50A'],
    ['#174', 'Breaker estándar 1x20A', 'Breaker falla a tierra GFCI 1x20A'],
    ['#175', 'Breaker falla a tierra GFCI 1x20A', 'Breaker dual AFCI/GFCI 1x20A'],
    ['#178', 'Cable THHN #10 blanco metro', 'Cable THHN #12 blanco metro'],
    ['#179', 'Cable THHN #12 blanco metro', 'Cable THHN #14 blanco metro'],
    ['#181', 'Bombillo LED 9W E27 luz cálida', 'Bombillo LED 9W E27 luz fría'],
    ['#193', 'Tornillo punta broca 8 x 1/2" 50 uds', 'Tornillo punta broca 8 x 1/2" 500 uds'],
    ['#194', 'Remache 1/8 x 1/2 25 uds', 'Remache 1/8 x 1/2 100 uds'],
    ['#209', 'Arandela plana 3/8" 10 uds', 'Arandela plana 3/8" 100 uds'],
    ['#210', 'Expander plástico 1/4" 20 uds', 'Expander metálico cuña 1/4" 4 uds'],
    ['#211', 'Codo PVC 90° 1/2"', 'Codo PVC 45° 1/2"'],
    ['#216', 'Tornillo gypsum punta fina 1-1/4"', 'Tornillo gypsum punta broca 1-1/4"'],
    ['#218', 'Arandela plana 3/8"', 'Arandela de presión 3/8"'],
    ['#219', 'Armella abierta 1/4"', 'Armella cerrada 1/4"'],
    ['#220', 'Broca concreto 3/8" x 6"', 'Broca concreto SDS Plus 3/8" x 6"'],
    ['#222', 'Disco corte metal 4-1/2"', 'Disco desbaste metal 4-1/2"'],
    ['#224', 'Lija de agua grano 120', 'Lija de madera grano 120'],
    ['#229', 'Candado llave tradicional 50mm', 'Candado combinación 50mm'],
    ['#230', 'Válvula bola PVC 1/2"', 'Válvula check PVC 1/2"'],
    ['#134', 'Bota RJ45 azul', 'Botas para conector RJ45 azul Nexxt AW103NXT02 (100 por paquete)'],
  ];

  for (const [id, nameA, nameB] of shouldSeparate) {
    it(`separa correctamente ${id}: "${nameA}" vs "${nameB}"`, () => {
      const groups = matcher.groupProducts([item('epa', nameA, 1000), item('construplaza', nameB, 2000)]);
      expect(groups).toHaveLength(2);
      expect(groups.every((g) => g.esExclusivo)).toBe(true);
    });
  }

  it('cruza correctamente #260-#290 (ISO 80000): Silicón 70 ml vs 70 mL', () => {
    const groups = matcher.groupProducts([
      item('epa', 'Silicón transparente RTV 70 ml Loctite', 1800),
      item('construplaza', 'Silicon transparente RTV 70 mL Loctite', 2100),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.esExclusivo).toBe(false);
  });
});