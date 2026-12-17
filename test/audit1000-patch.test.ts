import { describe, expect, it } from 'vitest';
import { ProductMatcher } from '../src/core/matcher/ProductMatcher';
import { expandUserQuery, SearchOrchestrator } from '../src/main/connectors/SearchOrchestrator';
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

describe('Regresión Auditoría 1000 Pruebas', () => {
  const matcher = new ProductMatcher();

  const shouldMatch: Array<[string, string, string, string]> = [
    [
      '#0213 Lija 9x11',
      'Lija de agua grano 100 Kualox',
      'Lija de agua para metal 9" x 11" grano 100 Kualox',
      'lija 100',
    ],
    [
      '#0224 Pistola silicon vs calafateo',
      'Pistola de silicón 9" Truper',
      'Pistola de calafateo 23 cm (9") Truper PICA-E',
      'pistola silicon',
    ],
    [
      '#0239 Varilla deformada vs corrugada',
      'Varilla construcción nacional deformada #3 (3/8") 6 m',
      'Varilla corrugada #3 3/8" (9.5 mm) x 6 metros',
      'varilla 3/8',
    ],
    [
      '#0248 Nivel burbuja cm/pulg',
      'Nivel de burbuja aluminio 24" Stanley',
      'Nivel aluminio 24 pulgadas (60 cm) Stanley',
      'nivel 24',
    ],
    [
      '#0401 Electrodo E6013 vs 6013',
      'Electrodo soldadura E6013 1/8" (3.2 mm) 1 kg Lincoln',
      'Electrodo 6013 3.2 mm (1/8") 1 kg Lincoln',
      'electrodo 6013',
    ],
    [
      '#0409 Corredera extensión total',
      'Corredera telescópica extensión total 16" (400 mm) par',
      'Corredera telescopica 400 mm 16" par',
      'corredera 16',
    ],
    [
      '#0411 Rodamiento 6203-2RS vs 6203 2RS',
      'Rodamiento balinera rígida bolas 6203-2RS SKF',
      'Rodamiento balinera 6203 2RS SKF',
      'balinera 6203',
    ],
    [
      '#0412 Manguera neumática PVC',
      'Manguera neumática aire PVC 3/8" x 15 m Truper',
      'Manguera para aire 9.5 mm (3/8") 15 metros Truper',
      'manguera aire 3/8',
    ],
    [
      '#0422 Conector RJ45 Cat6',
      'Conector plug RJ45 Cat6 100 uds',
      'Conector RJ45 categoria 6 bolsa 100 unidades',
      'conector rj45',
    ],
    [
      '#0611 Cinta métrica vs flexómetro',
      'Cinta métrica 5 m (16 ft) Truper',
      'Flexómetro 5 metros 16 pies Truper',
      'cinta 5m',
    ],
    [
      '#0612 Escuadra carpintero vs metálica',
      'Escuadra carpintero 12" (300 mm) Stanley',
      'Escuadra metálica 300 mm 12" Stanley',
      'escuadra 12',
    ],
    [
      '#0613 Cincel punta vs hexagonal',
      'Cincel punta 12" (300 mm) Emtop',
      'Cincel hexagonal 300 mm 12" Emtop',
      'cincel 12',
    ],
    [
      '#0614 Llave ajustable vs francesa',
      'Llave ajustable 10" (250 mm) Stanley',
      'Llave francesa ajustable 250 mm 10" Stanley',
      'llave ajustable 10',
    ],
  ];

  for (const [label, a, b, q] of shouldMatch) {
    it(`cruza correctamente ${label}`, () => {
      const groups = matcher.groupProducts([item('epa', a, 2500), item('construplaza', b, 2600)], q);
      expect(groups).toHaveLength(1);
      expect(groups[0]?.esExclusivo).toBe(false);
    });
  }

  const shouldSeparate: Array<[string, string, string, string]> = [
    ['#0345 Caja octogonal vs tapa', 'Caja octogonal EMT', 'Tapa para caja octogonal EMT', 'caja emt'],
    ['#0346 Caja rectangular vs tapa ciega', 'Caja rectangular EMT', 'Tapa ciega caja rectangular EMT', 'cajita rectangular'],
    ['#0347 Taladro vs llave chuck', 'Taladro percutor 1/2"', 'Llave chuck para taladro 1/2"', 'taladro'],
    ['#0348 Serrucho vs hoja repuesto', 'Serrucho 20"', 'Hoja repuesto serrucho 20"', 'serrucho'],
    ['#0050 Tubo EMT vs curva', 'Tubo EMT 1/2" UL 1,07 mm', 'Curva para tubo EMT 12 mm (1/2")', 'tubo emt 1/2'],
    ['#0059 Manguera vs empaque', 'Manguera de nivel transparente 1/2"', 'Empaque Manguera 12 mm', 'manguera 1/2'],
    ['#0113 Caladora vs hoja', 'Sierra caladora inalambrica 20V Dewalt', 'Hoja sierra caladora', 'sierra caladora'],
    ['#0115 Esmeriladora vs engranaje', 'Esmeriladora angular inalámbrica 4 1/2"', 'Repuesto engranaje completo para esmeriladora angular 4 1/2"', 'esmeriladora'],
    ['#0140 Lijadora vs retenedor', 'Lijadora roto orbital', 'Repuesto retenedor para lijadora orbital Dewalt', 'lijadora'],
  ];

  for (const [label, a, b, q] of shouldSeparate) {
    it(`aísla correctamente ${label}`, () => {
      const groups = matcher.groupProducts([item('epa', a, 10000), item('construplaza', b, 1000)], q);
      expect(groups).toHaveLength(2);
      expect(groups.every((g) => g.esExclusivo)).toBe(true);
    });
  }

  it('agrupa correctamente ráfagas concurrentes de ítems 0..9 sin mutación ni falso mixto', async () => {
    const burstOrch = new SearchOrchestrator([
      { tienda: 'epa', async search(q) { return [item('epa', `Producto ${q} 1/2"`, 1500)]; } },
      { tienda: 'ellagar', async search(q) { return [item('ellagar', `Producto ${q} 12 mm (1/2")`, 1550)]; } },
      { tienda: 'construplaza', async search(q) { return [item('construplaza', `Producto ${q} 1/2"`, 1490)]; } },
    ]);

    const results = await Promise.all(
      Array.from({ length: 50 }, (_, idx) => burstOrch.search(`rafaga item ${idx % 10}`))
    );

    for (const res of results) {
      expect(res.grupos).toHaveLength(1);
      expect(res.grupos[0]?.esExclusivo).toBe(false);
      expect(res.estadosTiendas).toHaveLength(3);
    }
  });

  it('expande tiquismos ferreteros costarricenses en SearchOrchestrator', () => {
    expect(expandUserQuery('perlin')).toBe('tubo estructural');
    expect(expandUserQuery('guaipe')).toBe('estopa');
    expect(expandUserQuery('macana')).toBe('barra excavadora');
    expect(expandUserQuery('frotacho')).toBe('llana');
    expect(expandUserQuery('llana lisa')).toBe('llana');
    expect(expandUserQuery('cachera lavamanos')).toBe('grifo lavamanos');
  });
});
