import { describe, expect, it } from 'vitest';
import { ProductMatcher } from '../src/core/matcher/ProductMatcher';
import { normalizeProduct } from '../src/core/normalizer/productNormalizer';
import type { Product } from '../src/shared/types';

describe('Normalizador de Productos Ferreteros', () => {
  it('extrae marca, medida y unidad cuando vienen embebidas en el nombre (caso El Lagar)', () => {
    const raw: Product = {
      tienda: 'ellagar',
      nombre: 'Martillo Una 16 Oz Fibra Vidrio Workpro',
      sku: '205411',
      precio: 4250,
      moneda: 'CRC',
      enlace: 'https://www.ellagar.com/ecommerce',
      disponible: true,
      esExclusivo: true,
    };

    const normalized = normalizeProduct(raw);
    expect(normalized.marca).toBe('WORKPRO');
    expect(normalized.medida).toBe('16');
    expect(normalized.unidad).toBe('oz');
  });

  it('extrae código de modelo de fabricante del título (caso Construplaza)', () => {
    const raw: Product = {
      tienda: 'construplaza',
      nombre: 'Martillo de uña curva 20 oz fibra de vidrio Emtop EHAMCH2001',
      sku: '6941556224110',
      marca: 'Emtop',
      precio: 3900,
      moneda: 'CRC',
      enlace: 'https://www.construplaza.com/martillo-emtop',
      disponible: true,
      esExclusivo: true,
    };

    const normalized = normalizeProduct(raw);
    expect(normalized.marca).toBe('EMTOP');
    expect(normalized.medida).toBe('20');
    expect(normalized.unidad).toBe('oz');
    expect(normalized.codigoFabricante).toBe('EHAMCH2001');
  });

  it('extrae cantidad de empaque y precio unitario en presentaciones de tornillería', () => {
    const raw: Product = {
      tienda: 'construplaza',
      nombre: 'Tornillo torlak punta broca · #8 x 1/2", 1000 por paquete',
      sku: '302',
      precio: 3000,
      moneda: 'CRC',
      enlace: 'https://www.construplaza.com/tornillo-1000',
      disponible: true,
      esExclusivo: true,
    };

    const normalized = normalizeProduct(raw);
    expect(normalized.medida).toBe('8 x 1/2');
    expect(normalized.unidad).toBe('pulg');
    expect(normalized.cantidadEmpaque).toBe(1000);
    expect(normalized.original.precioUnitario).toBe(3);
  });
});

describe('Motor de Cruce (ProductMatcher) y Flag de Exclusividad', () => {
  const matcher = new ProductMatcher();

  it('agrupa productos equivalentes entre tiendas distintas por similitud difusa y marca el mejor precio', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Martillo de uña 16 oz mango fibra de vidrio Workpro',
        sku: 'EPA-001',
        marca: 'Workpro',
        precio: 4850,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/martillo-workpro',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Martillo Una 16 Oz Fibra Vidrio Workpro',
        sku: '205411',
        precio: 4100,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'construplaza',
        nombre: 'Martillo de uña 16 oz fibra de vidrio Workpro WP241003',
        sku: '6941556299999',
        marca: 'Workpro',
        precio: 4400,
        moneda: 'CRC',
        enlace: 'https://www.construplaza.com/martillo-workpro',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts);
    expect(groups).toHaveLength(1);

    const group = groups[0]!;
    expect(group.esExclusivo).toBe(false);
    expect(group.tiendaUnica).toBeUndefined();
    expect(Object.keys(group.ofertas)).toEqual(['epa', 'ellagar', 'construplaza']);
    expect(group.mejorPrecio).toEqual({
      tienda: 'ellagar',
      precio: 4100,
    });
  });

  it('agrupa inmediatamente por coincidencia exacta de código de fabricante', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Martillo carpintero mango fibra WP241003',
        sku: 'EPA-99',
        precio: 5200,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/p1',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'construplaza',
        nombre: 'Herramienta manual de golpeo Workpro WP241003',
        sku: 'CP-99',
        precio: 4600,
        moneda: 'CRC',
        enlace: 'https://www.construplaza.com/p2',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.esExclusivo).toBe(false);
    expect(groups[0]?.codigoFabricante).toBe('WP241003');
    expect(groups[0]?.mejorPrecio.tienda).toBe('construplaza');
  });

  it('mantiene separados productos con distinta medida o marca y les asigna el flag esExclusivo', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Martillo de uña 16 oz Workpro',
        sku: '1',
        marca: 'Workpro',
        precio: 4500,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/1',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Martillo Una 20 Oz Workpro',
        sku: '2',
        precio: 5500,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'construplaza',
        nombre: 'Martillo de uña 16 oz Truper',
        sku: '3',
        marca: 'Truper',
        precio: 4300,
        moneda: 'CRC',
        enlace: 'https://www.construplaza.com/3',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts);
    expect(groups).toHaveLength(3);
    for (const g of groups) {
      expect(g.esExclusivo).toBe(true);
      expect(g.tiendaUnica).toBeDefined();
    }
  });

  it('no agrupa categorías distintas de la misma marca (ej. Adaptador vs Broca o Acople vs Brocha)', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'ellagar',
        nombre: 'Adaptador Cubo 1/4" A 3/8" Stanley',
        sku: '101',
        precio: 3000,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'construplaza',
        nombre: 'Broca para concreto 1/4" x 4" Stanley STA53065C',
        sku: '102',
        marca: 'Stanley',
        precio: 450,
        moneda: 'CRC',
        enlace: 'https://www.construplaza.com/broca',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Acople Macho Manguera Plastico Click-M Truper',
        sku: '103',
        precio: 320,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'construplaza',
        nombre: 'Brocha con mango de plastico 2" Truper BRT-2 / 14483',
        sku: '104',
        marca: 'Truper',
        precio: 600,
        moneda: 'CRC',
        enlace: 'https://www.construplaza.com/brocha',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts);
    expect(groups).toHaveLength(4);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);
  });

  it('distingue dimensiones mixtas (ej. 1" x 8 m vs 1" x 5 m) y marcas distintas', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Cinta métrica 1" x 8 m',
        sku: '201',
        marca: 'Stanley',
        precio: 8402.65,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/cinta-8m',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Cinta Metrica 1" X 5 m Knight',
        sku: '202',
        precio: 5100,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts);
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);
  });

  it('separa presentaciones distintas (50 uds vs 1000 uds) bajo regla Poka-Yoke y calcula mejorPrecioUnitario por empaque', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Tornillo Torlack punta broca 8 x 1/2" 50 uds',
        sku: '301',
        marca: 'Universal de tornillos',
        precio: 176.99,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/tornillo-50',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'construplaza',
        nombre: 'Tornillo torlak punta broca · #8 x 1/2", 1000 por paquete',
        sku: '302',
        marca: 'Universal de tornillos',
        precio: 3000,
        moneda: 'CRC',
        enlace: 'https://www.construplaza.com/tornillo-1000',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts, 'tornillo punta broca 8 x 1/2');
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);

    const group50 = groups.find((g) => g.mejorPrecio.tienda === 'epa')!;
    expect(group50.mejorPrecioUnitario).toEqual({
      tienda: 'epa',
      precioUnitario: 3.54,
      cantidadEmpaque: 50,
      precioPaquete: 176.99,
    });

    const group1000 = groups.find((g) => g.mejorPrecio.tienda === 'construplaza')!;
    expect(group1000.mejorPrecioUnitario).toEqual({
      tienda: 'construplaza',
      precioUnitario: 3,
      cantidadEmpaque: 1000,
      precioPaquete: 3000,
    });
  });

  it('separa presentaciones de 50 uds y 1000 uds cuando el usuario SÍ especifica cantidad en la búsqueda', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Tornillo Torlack punta broca 8 x 1/2" 50 uds',
        sku: '301',
        marca: 'Universal de tornillos',
        precio: 176.99,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/tornillo-50',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'construplaza',
        nombre: 'Tornillo torlak punta broca · #8 x 1/2", 1000 por paquete',
        sku: '302',
        marca: 'Universal de tornillos',
        precio: 3000,
        moneda: 'CRC',
        enlace: 'https://www.construplaza.com/tornillo-1000',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts, 'tornillo punta broca 8 x 1/2 50');
    expect(groups).toHaveLength(2);
    expect(groups.every((g) => g.esExclusivo)).toBe(true);
  });

  it('elige la variante exacta y más barata en lugar de la primera aparición (caso Acople Hembra Truper)', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Acople rápido hembra para manguera 3/4" plástico Truper',
        sku: '15398397509734',
        marca: 'Truper',
        precio: 695,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/es-cr/products/acople-hembra',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Acople Rapido Plastico Manguera 3/4" Truper',
        sku: '7083464',
        precio: 1340,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Acople Hembra Plastico Manguera 3/4" Truper',
        sku: '7063012',
        precio: 350,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts);
    expect(groups).toHaveLength(1);

    const group = groups[0]!;
    expect(group.ofertas.epa?.precio).toBe(695);
    expect(group.ofertas.ellagar?.sku).toBe('7063012');
    expect(group.ofertas.ellagar?.precio).toBe(350);
    expect(group.mejorPrecio).toEqual({
      tienda: 'ellagar',
      precio: 350,
    });
    expect(group.alternativas?.ellagar).toHaveLength(1);
    expect(group.alternativas?.ellagar?.[0]?.sku).toBe('7083464');
  });

  it('desempata por menor precio cuando una tienda tiene varias opciones equivalentes', () => {
    const mockProducts: Product[] = [
      {
        tienda: 'epa',
        nombre: 'Martillo de uña 16 oz Truper',
        sku: 'EPA-M16',
        marca: 'Truper',
        precio: 5200,
        moneda: 'CRC',
        enlace: 'https://cr.epaenlinea.com/martillo-16',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Martillo Uña 16 Oz Truper',
        sku: 'LAG-CARO',
        precio: 4900,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
      {
        tienda: 'ellagar',
        nombre: 'Martillo Uña 16 Oz Truper',
        sku: 'LAG-BARATO',
        precio: 3850,
        moneda: 'CRC',
        enlace: 'https://www.ellagar.com/ecommerce',
        disponible: true,
        esExclusivo: true,
      },
    ];

    const groups = matcher.groupProducts(mockProducts);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.ofertas.ellagar?.sku).toBe('LAG-BARATO');
    expect(groups[0]?.ofertas.ellagar?.precio).toBe(3850);
    expect(groups[0]?.mejorPrecio).toEqual({
      tienda: 'ellagar',
      precio: 3850,
    });
  });
});