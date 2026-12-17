# CRR Cotizaciones

Aplicación de escritorio en **Electron + React + TypeScript** para comparar precios en tiempo real entre las principales ferreterías de Costa Rica (**Construplaza**, **EPA** y **El Lagar**), normalizar medidas bajo criterios **ISO 80000**, agrupar productos equivalentes y generar cotizaciones optimizadas en **Excel (`.xlsx`)**.

## Características principales

- **Búsqueda paralela en tiempo real:** Consulta simultáneamente Construplaza, EPA y El Lagar con tolerancia a fallos parciales, caché en memoria (TTL + LRU) y deduplicación de consultas en vuelo.
- **Motor de normalización y cruce (`Poka-Yoke`):**
  - Conversión de medidas imperiales y métricas (`1/2"` ↔ `12 mm`, `1-1/4"` ↔ `32 mm`, `ml`/`mL`, `g`/`kg`).
  - Detección de marca, código de fabricante, empaque por lote, especificaciones eléctricas (`amperaje`, `polos`, `AWG`) y aislamiento estricto entre producto principal y repuestos/accesorios.
  - Expansión de tiquismos y jerga ferretera de Costa Rica (`perlin`, `guaipe`, `macana`, `frotacho`, `cachera`, `perra`, `playo`, `tirro`, etc.).
- **Interfaz moderna (Modo Claro / Modo Noche):**
  - Miniaturas de producto, paginación (20 grupos por página), filtros no exclusivos por tienda (`Construplaza`, `EPA`, `El Lagar`), filtro de cruces multi-tienda y alertas de dispersión atípica.
  - **Boleta de Materiales** persistente en `localStorage` con cálculo automático de **Compra Mixta Óptima**, selección manual por tienda (`+ Cotizar`) y cantidad editable.
- **Exportación a Excel (`.xlsx`):** Genera libros de Excel con tabla estilizada, formato de moneda (`₡#,##0`) y autofiltro mediante `exceljs`.

## Estructura del proyecto

```text
src/
├── shared/        # Contratos y tipos TypeScript compartidos (IPC, Product, UI)
├── core/          # Lógica pura: normalizador, motor de cruce (Fuse.js) y caché
├── main/          # Proceso principal Electron, conectores de tiendas y exportación .xlsx
└── renderer/      # Interfaz React + Vite (componentes, estilos, bridge)
test/              # Pruebas unitarias y de regresión (Vitest)
build/             # Íconos de empaquetado (icon.png 256x256)
```

## Requisitos

- **Node.js** 20 o superior
- **npm**

## Instalación y uso

```bash
# Instalar dependencias
npm install

# Ejecutar pruebas unitarias (Vitest) y verificación de tipos
npm run typecheck
npm test

# Iniciar la aplicación en modo producción local
npm start

# Generar ejecutables para Windows (.exe portable e instalador Setup) en release/
npm run dist
```

## Tecnologías

- **Electron** + **React** + **TypeScript** + **Vite**
- **Fuse.js** (búsqueda difusa), **Axios** (conectores HTTP), **ExcelJS** (exportación `.xlsx`)
- **Vitest** (pruebas automatizadas) y **electron-builder** (empaquetado Windows)

## Hoja de ruta

- Ampliar los tipos de filtro disponibles para refinar los resultados de búsqueda.
- Seguir fortaleciendo el normalizador (`productNormalizer`) y el motor de cruce (`ProductMatcher`) para cubrir nuevos casos borde y reducir falsos positivos.
