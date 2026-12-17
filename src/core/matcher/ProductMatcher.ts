import Fuse from 'fuse.js';
import type { ComparisonGroup, Product, StoreId } from '../../shared/types';
import {
  extractRequestedPackQuantity,
  KNOWN_BRAND_SET,
  type NormalizedProduct,
  normalizeProduct,
  stripAccents,
} from '../normalizer/productNormalizer';

export interface ProductMatcherOptions {
  /** Umbral de distancia Fuse.js (0.0 = exacto, 1.0 = cualquiera). Por defecto 0.28 */
  fuseThreshold?: number;
}

const SUBTYPE_MODIFIERS = new Set([
  'hembra',
  'macho',
  'doble',
  'triple',
  'sencillo',
  'curva',
  'recta',
  'phillips',
  'cruz',
  'plana',
  'paleta',
  'hexagonal',
  'concreto',
  'mamposteria',
  'madera',
  'metal',
  'porcelanato',
  'diamante',
  'pvc',
  'cpvc',
  'galvanizado',
  'inoxidable',
  'digital',
  'inalambrico',
  'profesional',
  'industrial',
  'gfci',
  'afci',
  'inserto',
  'metalico',
  'metalica',
  'angular',
  'chorro',
  'paso',
  'adhesiva',
  'nema',
  'llave',
  'forro',
  'conduflex',
  'poliducto',
  'sensor',
  'fotocelda',
  'rgb',
  'rgbw',
  'corte',
  'desbaste',
  'bola',
  'cheque',
  'latex',
  'esmalte',
  'oxigeno',
  'acetileno',
]);

// Pares mutuamente excluyentes (Poka-Yoke: impide cruzar variantes funcionalmente distintas)
const OPPOSITE_MODIFIER_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['macho', 'hembra'],
  ['curva', 'recta'],
  ['phillips', 'plana'],
  ['cruz', 'paleta'],
  ['concreto', 'madera'],
  ['concreto', 'metal'],
  ['madera', 'metal'],
  ['porcelanato', 'metal'],
  ['diamante', 'metal'],
  ['vidrio', 'metal'],
  ['agua', 'madera'],
  ['agua', 'hierro'],
  ['chorro', 'paso'],
  ['chorro', 'angular'],
  ['paso', 'angular'],
  ['gfci', 'sencillo'],
  ['sencillo', 'doble'],
  ['sencillo', 'triple'],
  ['doble', 'triple'],
  ['fina', 'broca'],
  ['brocha', 'broca'],
  ['plana', 'presion'],
  ['abierta', 'cerrada'],
  ['abierto', 'cerrado'],
  ['corte', 'desbaste'],
  ['llave', 'combinacion'],
  ['bola', 'cheque'],
  ['bola', 'compuerta'],
  ['cheque', 'compuerta'],
  ['calida', 'fria'],
  ['calido', 'frio'],
  ['dorada', 'negra'],
  ['dorado', 'negro'],
  ['sae', 'mm'],
  ['sae', 'milimetrica'],
  ['sae', 'milimetrico'],
  ['corrugada', 'cuadrada'],
  ['deformada', 'cuadrada'],
  ['corrugada', 'lisa'],
  ['deformada', 'lisa'],
  ['espuma', 'cerda'],
  ['espuma', 'poliester'],
  ['magnetico', 'cuna'],
  ['magnetica', 'cuna'],
  ['latex', 'esmalte'],
  ['oxigeno', 'acetileno'],
  ['explosivo', 'gypsum'],
  ['explosiva', 'gypsum'],
  ['resorte', 'sargento'],
  ['aislante', 'metrica'],
  ['masking', 'aislante'],
  ['masking', 'metrica'],
  ['fastyl', 'ultradry'],
  ['maxiseal', 'maxiplug'],
  ['corrostop', 'eliminator'],
  ['sikalastic', 'igol'],
  ['inoxidable', 'vinil'],
  ['sikalastic', 'igol'],
  ['inoxidable', 'vinil'],
  ['biex', 'cortinero'],
  ['biex', 'cortinera'],
  ['conduit', 'cortinero'],
  ['conduit', 'cortinera'],
];


const ACCESSORY_OR_COMPONENT_HEAD_NOUNS = new Set([
  'repuesto',
  'tapa',
  'hoja',
  'empaque',
  'curva',
  'soporte',
  'mariposa',
  'engranaje',
  'corona',
  'retenedor',
  'cabo',
  'mango',
  'rueda',
  'funda',
  'cartucho',
  'porta',
  'boquilla',
  'chuk',
  'chuck',
  'disco',
  'broca',
  'bota',
  'botas',
  'adaptador',
  'cargador',
  'bateria',
  'carbon',
  'carbones',
  'escobilla',
  'escobillas',
]);

const STRICT_MATERIALS = new Set(['pvc', 'cpvc', 'hg', 'emt', 'espuma']);

const SOFT_DESCRIPTOR_TOKENS = new Set([
  'burbuja',
  'extension',
  'total',
  'neumatica',
  'rigida',
  'bolas',
  'metal',
  'profesional',
  'industrial',
  'nacional',
  'construccion',
  'plug',
]);

function effectiveUnitCost(product: Product): number {
  if (product.precio <= 0) return Number.POSITIVE_INFINITY;
  const qty = product.cantidadEmpaque && product.cantidadEmpaque > 1 ? product.cantidadEmpaque : 1;
  return product.precio / qty;
}

function hasAsymmetricFlag(textA: string, textB: string, pattern: RegExp): boolean {
  return pattern.test(textA) !== pattern.test(textB);
}

export class ProductMatcher {
  private readonly fuseThreshold: number;

  constructor(options: ProductMatcherOptions = {}) {
    this.fuseThreshold = options.fuseThreshold ?? 0.28;
  }

  groupProducts(products: readonly Product[], query?: string): ComparisonGroup[] {
    if (products.length === 0) return [];

    const requestedPackQty = extractRequestedPackQuantity(query);
    const queryLower = stripAccents(query ?? '').toLowerCase();
    const userAskedForSparePart = /\brepuesto\b/.test(queryLower);
    const askedBrochaOnly = /\bbrochas?\b/.test(queryLower) && !/\bbrocas?\b/.test(queryLower);
    const askedBrocaOnly = /\bbrocas?\b/.test(queryLower) && !/\bbrochas?\b/.test(queryLower);

    const filteredProducts = products.filter((p) => {
      const nameLower = stripAccents(p.nombre).toLowerCase();
      if (askedBrochaOnly && /\bbrocas?\b/.test(nameLower) && !/\bbrochas?\b/.test(nameLower)) {
        return false;
      }
      if (askedBrocaOnly && /\bbrochas?\b/.test(nameLower) && !/\bbrocas?\b/.test(nameLower)) {
        return false;
      }
      return true;
    });

    if (filteredProducts.length === 0) return [];

    const normalizedList = filteredProducts.map((p) => normalizeProduct(p));
    const usedIndices = new Set<number>();
    const buckets: NormalizedProduct[][] = [];

    for (let i = 0; i < normalizedList.length; i++) {
      if (usedIndices.has(i)) continue;

      const anchor = normalizedList[i];
      if (!anchor) continue;

      usedIndices.add(i);
      const bucket: NormalizedProduct[] = [anchor];

      const allUnused: Array<{ index: number; item: NormalizedProduct }> = [];
      for (let j = 0; j < normalizedList.length; j++) {
        if (usedIndices.has(j)) continue;
        const candidate = normalizedList[j];
        if (!candidate) continue;
        allUnused.push({ index: j, item: candidate });
      }

      if (allUnused.length > 0) {
        // Paso 1: Coincidencia exacta de código de fabricante (exigiendo compatibilidad física)
        if (anchor.codigoFabricante) {
          for (const cand of allUnused) {
            if (usedIndices.has(cand.index)) continue;
            if (
              cand.item.codigoFabricante &&
              cand.item.codigoFabricante === anchor.codigoFabricante &&
              this.arePhysicalSpecsCompatible(anchor, cand.item)
            ) {
              usedIndices.add(cand.index);
              bucket.push(cand.item);
            }
          }
        }

        // Paso 2a: Coincidencia exacta de título normalizado o núcleo (evita truncamiento Bitap > 32 chars)
        for (const cand of allUnused) {
          if (usedIndices.has(cand.index)) continue;
          if (
            (cand.item.normalizedName === anchor.normalizedName ||
              cand.item.coreTitle === anchor.coreTitle) &&
            this.areAttributesCompatible(anchor, cand.item)
          ) {
            usedIndices.add(cand.index);
            bucket.push(cand.item);
          }
        }

        // Paso 2b: Búsqueda difusa con Fuse.js sobre los candidatos restantes
        const remainingForFuse = allUnused.filter((c) => !usedIndices.has(c.index));

        if (remainingForFuse.length > 0) {
          const fuse = new Fuse(remainingForFuse, {
            keys: ['item.coreTitle', 'item.normalizedName'],
            includeScore: true,
            threshold: this.fuseThreshold,
            ignoreLocation: true,
            minMatchCharLength: 3,
          });

          const fuzzyResults = fuse.search(anchor.coreTitle || anchor.normalizedName);

          for (const match of fuzzyResults) {
            const cand = match.item;
            if (usedIndices.has(cand.index)) continue;

            if (this.areAttributesCompatible(anchor, cand.item)) {
              usedIndices.add(cand.index);
              bucket.push(cand.item);
            }
          }
        }

        // Paso 3: Barrido de respaldo para artículos compatibles con especificación técnica/dimensional compartida
        for (const cand of allUnused) {
          if (usedIndices.has(cand.index)) continue;
          const hasSharedSpec =
            Boolean(anchor.medida && cand.item.medida === anchor.medida) ||
            Boolean(anchor.potencia && cand.item.potencia === anchor.potencia) ||
            Boolean(anchor.capacitancia && cand.item.capacitancia === anchor.capacitancia) ||
            Boolean(anchor.amperaje && cand.item.amperaje === anchor.amperaje) ||
            Boolean(anchor.fuerzaLbs && cand.item.fuerzaLbs === anchor.fuerzaLbs) ||
            Boolean(anchor.codigoTecnico && cand.item.codigoTecnico === anchor.codigoTecnico) ||
            Boolean(
              anchor.pesoGramos !== undefined &&
                cand.item.pesoGramos !== undefined &&
                Math.abs(anchor.pesoGramos - cand.item.pesoGramos) <= 1
            ) ||
            Boolean(
              anchor.volumenMl !== undefined &&
                cand.item.volumenMl !== undefined &&
                Math.abs(anchor.volumenMl - cand.item.volumenMl) <= 10
            );

          if (hasSharedSpec && this.areAttributesCompatible(anchor, cand.item)) {
            usedIndices.add(cand.index);
            bucket.push(cand.item);
          }
        }
      }

      buckets.push(bucket);
    }

    const groups = buckets.map((bucket, idx) =>
      this.buildComparisonGroup(bucket, idx, requestedPackQty)
    );

    return groups.sort((a, b) => {
      const aSparePenalty =
        !userAskedForSparePart && /^repuesto\b/i.test(a.nombreNormalizado) ? 1 : 0;
      const bSparePenalty =
        !userAskedForSparePart && /^repuesto\b/i.test(b.nombreNormalizado) ? 1 : 0;
      if (aSparePenalty !== bSparePenalty) {
        return aSparePenalty - bSparePenalty;
      }

      const countA = Object.keys(a.ofertas).length;
      const countB = Object.keys(b.ofertas).length;
      if (countB !== countA) return countB - countA;

      return a.mejorPrecio.precio - b.mejorPrecio.precio;
    });
  }

  private arePhysicalSpecsCompatible(a: NormalizedProduct, b: NormalizedProduct): boolean {
    if (a.unidad && b.unidad && a.unidad !== b.unidad) return false;
    if (a.medida && b.medida && a.medida !== b.medida) return false;
    if (a.sistemaMedida && b.sistemaMedida && a.sistemaMedida !== b.sistemaMedida) return false;
    if (a.longitud && b.longitud && a.longitud !== b.longitud) return false;
    if (a.voltaje && b.voltaje && a.voltaje !== b.voltaje) return false;
    if (a.potencia && b.potencia && a.potencia !== b.potencia) return false;
    if (a.capacitancia && b.capacitancia && a.capacitancia !== b.capacitancia) return false;
    if (a.fuerzaLbs && b.fuerzaLbs && a.fuerzaLbs !== b.fuerzaLbs) return false;
    if (a.codigoTecnico && b.codigoTecnico && a.codigoTecnico !== b.codigoTecnico) return false;
    if (a.material && b.material && a.material !== b.material) return false;
    if (a.perfil && b.perfil && a.perfil !== b.perfil) return false;
    if (a.mecanismo && b.mecanismo && a.mecanismo !== b.mecanismo) return false;
    if (a.cedula && b.cedula && a.cedula !== b.cedula) return false;
    if (a.grano && b.grano && a.grano !== b.grano) return false;
    if (a.polos && b.polos && a.polos !== b.polos) return false;
    if (a.amperaje && b.amperaje && a.amperaje !== b.amperaje) return false;
    if (a.calibreAwg && b.calibreAwg && a.calibreAwg !== b.calibreAwg) return false;
    if (a.angulo && b.angulo && a.angulo !== b.angulo) return false;
    if (a.temperaturaLuz && b.temperaturaLuz && a.temperaturaLuz !== b.temperaturaLuz) return false;
    if (a.acabadoColor && b.acabadoColor && a.acabadoColor !== b.acabadoColor) return false;

    if (
      a.pesoGramos !== undefined &&
      b.pesoGramos !== undefined &&
      Math.abs(a.pesoGramos - b.pesoGramos) > 1
    ) {
      return false;
    }

    if (
      a.volumenMl !== undefined &&
      b.volumenMl !== undefined &&
      Math.abs(a.volumenMl - b.volumenMl) > 10
    ) {
      return false;
    }

    const qtyA = a.cantidadEmpaque ?? 1;
    const qtyB = b.cantidadEmpaque ?? 1;
    if (qtyA !== qtyB) return false;

    return true;
  }

  private areAttributesCompatible(a: NormalizedProduct, b: NormalizedProduct): boolean {
    // 1. Marcas: si alguna es marca comercial conocida, exigir coincidencia exacta
    const aIsKnownBrand = Boolean(a.marca && KNOWN_BRAND_SET.has(a.marca));
    const bIsKnownBrand = Boolean(b.marca && KNOWN_BRAND_SET.has(b.marca));
    if ((aIsKnownBrand || bIsKnownBrand) && a.marca !== b.marca) {
      return false;
    }

    // 1b. No mezclar repuestos explícitos con artículos principales
    if (a.esRepuesto !== b.esRepuesto) {
      return false;
    }

    // 2. Especificaciones físicas y técnicas
    if (!this.arePhysicalSpecsCompatible(a, b)) {
      return false;
    }

    // Anclaje exacto Marca + MPN cuando ambas especificaciones físicas son compatibles
    const exactBrandAndMpn = Boolean(
      a.marca &&
        b.marca &&
        a.marca === b.marca &&
        a.codigoFabricante &&
        b.codigoFabricante &&
        a.codigoFabricante === b.codigoFabricante
    );

    // 3. Presencia asimétrica en atributos críticos
    if ((a.medida && !b.medida) || (!a.medida && b.medida)) return false;
    if ((a.longitud && !b.longitud) || (!a.longitud && b.longitud)) return false;
    if ((a.grano && !b.grano) || (!a.grano && b.grano)) return false;
    if ((a.polos && !b.polos) || (!a.polos && b.polos)) return false;
    if ((a.amperaje && !b.amperaje) || (!a.amperaje && b.amperaje)) return false;
    if ((a.calibreAwg && !b.calibreAwg) || (!a.calibreAwg && b.calibreAwg)) return false;
    if ((a.potencia && !b.potencia) || (!a.potencia && b.potencia)) return false;
    if ((a.capacitancia && !b.capacitancia) || (!a.capacitancia && b.capacitancia)) return false;
    if ((a.fuerzaLbs && !b.fuerzaLbs) || (!a.fuerzaLbs && b.fuerzaLbs)) return false;
    if ((a.codigoTecnico && !b.codigoTecnico) || (!a.codigoTecnico && b.codigoTecnico)) return false;
    if ((a.temperaturaLuz && !b.temperaturaLuz) || (!a.temperaturaLuz && b.temperaturaLuz)) {
      return false;
    }
    if (
      (a.pesoGramos !== undefined && b.pesoGramos === undefined) ||
      (a.pesoGramos === undefined && b.pesoGramos !== undefined)
    ) {
      return false;
    }
    if (
      (a.volumenMl !== undefined && b.volumenMl === undefined) ||
      (a.volumenMl === undefined && b.volumenMl !== undefined)
    ) {
      return false;
    }

    const textA = a.normalizedName;
    const textB = b.normalizedName;

    // Exigir presencia simétrica de material solo en tuberías/conduit/brochas donde cambia el tipo
    const bothHoses = /\bmanguera\b/.test(textA) && /\bmanguera\b/.test(textB);
    if (!exactBrandAndMpn && !bothHoses) {
      const aStrictMat = Boolean(a.material && STRICT_MATERIALS.has(a.material));
      const bStrictMat = Boolean(b.material && STRICT_MATERIALS.has(b.material));
      if (aStrictMat !== bStrictMat) return false;
    }

    // 4. Bloqueos asimétricos Poka-Yoke
    if (hasAsymmetricFlag(textA, textB, /\bexplosiv[ao]\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bmilimetric[ao]s?\b|\bmetric[ao]s?\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bcortiner[oa]s?\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bbiex\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\b(?:de\s+|con\s+)?tiras\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\barnes\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bsin llave\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\binserto\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bpoliducto\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bsensor\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bfotocelda\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\brgbw?\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\b(?:juego|set|kit)\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bprivacidad\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bpremium\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bentry\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bmixt[ao]s?\b/)) return false;
    if (
      hasAsymmetricFlag(
        textA,
        textB,
        /\b(?:gfci|gfi)\b|\bfalla\s+(?:a\s+)?tierra\b|\bdiferencial\b/
      )
    ) {
      return false;
    }
    if (hasAsymmetricFlag(textA, textB, /\bc?afci\b|\bfalla\s+(?:de\s+)?arco\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bsds(?:\s*(?:plus|max))?\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bnema\s*3r\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bno adhesiv[ao]\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bsin forro\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bconduflex\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bsch80\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bplastic[ao]\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bcromad[ao]\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bpresion\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bgrower\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bcombinacion\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bbola\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bcheque\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bcompuerta\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bglobo\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bmariposa\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bvela\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bpar\s*(?:20|30|38)\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bmr\s*16\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bgu\s*10\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\btipo\s*c\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bexplosiv[ao]\b/)) return false;
    if (hasAsymmetricFlag(textA, textB, /\bmilimetric[ao]s?\b|\bmetric[ao]s?\b/)) return false;
    if (
      hasAsymmetricFlag(
        textA,
        textB,
        /\b(?:rj\s*45|rj\s*11|cat\s*5e?|cat\s*6a?|computo|datos|red|telefono|telefonico|coaxial|tv|hdmi|usb)\b/
      )
    ) {
      return false;
    }

    // Evitar cruzar rollo/caja de 100m con venta por metro
    if (
      hasAsymmetricFlag(textA, textB, /\b(?:kaja|rollo|100\s*m)\b/) &&
      (/\bmetro\b|\bm\b/.test(textA) || /\bmetro\b|\bm\b/.test(textB))
    ) {
      return false;
    }

    const setA = new Set(a.descriptorTokens);
    const setB = new Set(b.descriptorTokens);

    // 5. Verificar sustantivo núcleo (head noun) y bloquear cruce entre producto principal y repuesto/accesorio
    const headA = a.headNoun ?? a.descriptorTokens[0];
    const headB = b.headNoun ?? b.descriptorTokens[0];
    if (headA && headB && !this.areNounsCompatible(headA, headB)) {
      const isAccessoryMismatch =
        ACCESSORY_OR_COMPONENT_HEAD_NOUNS.has(headA) ||
        ACCESSORY_OR_COMPONENT_HEAD_NOUNS.has(headB) ||
        (headA === 'llave' &&
          /\bllave\s+(?:de\s+)?chu[ck]+k?\b|\bllave\s+para\s+taladro\b/.test(textA)) ||
        (headB === 'llave' &&
          /\bllave\s+(?:de\s+)?chu[ck]+k?\b|\bllave\s+para\s+taladro\b/.test(textB)) ||
        a.forTargetTokens.includes(headB) ||
        b.forTargetTokens.includes(headA);

      if (isAccessoryMismatch) {
        return false;
      }

      const sharesCoreNoun = setA.has(headB) || setB.has(headA);
      if (!sharesCoreNoun) {
        return false;
      }
    }

    // 6. Evitar cruzar piezas opuestas
    for (const [modX, modY] of OPPOSITE_MODIFIER_PAIRS) {
      if ((setA.has(modX) && setB.has(modY)) || (setA.has(modY) && setB.has(modX))) {
        return false;
      }
    }

    // 7. Solapamiento mínimo en palabras descriptivas clave (suavizando descriptores informativos si hay ancla fuerte)
    const hasStrongSpecAnchor = Boolean(
      (a.marca && b.marca && a.marca === b.marca && a.medida && b.medida && a.medida === b.medida) ||
        (a.codigoTecnico && b.codigoTecnico && a.codigoTecnico === b.codigoTecnico)
    );
    const minOverlap = hasStrongSpecAnchor ? 0.33 : 0.5;

    if (!exactBrandAndMpn && setA.size > 0 && setB.size > 0) {
      const effA = hasStrongSpecAnchor
        ? new Set([...setA].filter((t) => !SOFT_DESCRIPTOR_TOKENS.has(t)))
        : setA;
      const effB = hasStrongSpecAnchor
        ? new Set([...setB].filter((t) => !SOFT_DESCRIPTOR_TOKENS.has(t)))
        : setB;
      const cmpA = effA.size > 0 ? effA : setA;
      const cmpB = effB.size > 0 ? effB : setB;

      let shared = 0;
      for (const tok of cmpA) {
        if (cmpB.has(tok)) shared++;
      }
      const minSize = Math.min(cmpA.size, cmpB.size);
      if (shared / minSize < minOverlap) {
        return false;
      }
    }

    return true;
  }

  private areNounsCompatible(nounA: string, nounB: string): boolean {
    if (nounA === nounB) return true;
    if (nounA === `${nounB}s` || nounB === `${nounA}s`) return true;
    const pairs: Array<[string, string]> = [
      ['atornillador', 'destornillador'],
      ['desatornillador', 'destornillador'],
      ['acople', 'acoplador'],
      ['cinta', 'flexometro'],
      ['llave', 'valvula'],
      ['tuberia', 'tubo'],
      ['breaker', 'interruptor'],
      ['balinera', 'rodamiento'],
      ['disco', 'hoja'],
    ];
    return pairs.some(
      ([x, y]) => (nounA === x && nounB === y) || (nounA === y && nounB === x)
    );
  }

  private computePairwiseScore(reference: NormalizedProduct, candidate: NormalizedProduct): number {
    let score = 0;

    if (
      reference.codigoFabricante &&
      candidate.codigoFabricante &&
      reference.codigoFabricante === candidate.codigoFabricante
    ) {
      score += 150;
    }

    const refTokens = new Set(reference.descriptorTokens);
    const candTokens = new Set(candidate.descriptorTokens);
    const union = new Set([...refTokens, ...candTokens]);

    let shared = 0;
    for (const tok of refTokens) {
      if (candTokens.has(tok)) shared++;
    }

    if (union.size > 0) {
      score += (shared / union.size) * 100;
    }

    for (const mod of SUBTYPE_MODIFIERS) {
      const refHas = refTokens.has(mod);
      const candHas = candTokens.has(mod);
      if (refHas && candHas) {
        score += 35;
      } else if (refHas !== candHas) {
        score -= 25;
      }
    }

    return score;
  }

  private selectBestCandidateForStore(
    storeItems: NormalizedProduct[],
    otherStoreItems: NormalizedProduct[],
    requestedPackQty?: number
  ): { best: NormalizedProduct; rest: NormalizedProduct[] } {
    if (storeItems.length === 1) {
      return { best: storeItems[0]!, rest: [] };
    }

    const scored = storeItems.map((candidate) => {
      let matchScore = 0;
      if (otherStoreItems.length > 0) {
        for (const peer of otherStoreItems) {
          const s = this.computePairwiseScore(peer, candidate);
          if (s > matchScore) matchScore = s;
        }
      }
      if (requestedPackQty !== undefined && candidate.cantidadEmpaque === requestedPackQty) {
        matchScore += 200;
      }
      return { candidate, matchScore };
    });

    const maxScore = Math.max(...scored.map((s) => s.matchScore));

    scored.sort((a, b) => {
      const scoreDiff = b.matchScore - a.matchScore;
      if (Math.abs(scoreDiff) > 15) {
        return scoreDiff;
      }
      if (a.matchScore === maxScore && b.matchScore < maxScore - 10) return -1;
      if (b.matchScore === maxScore && a.matchScore < maxScore - 10) return 1;

      const aValid = a.candidate.original.disponible && a.candidate.original.precio > 0;
      const bValid = b.candidate.original.disponible && b.candidate.original.precio > 0;
      if (aValid !== bValid) return aValid ? -1 : 1;

      const unitDiff =
        effectiveUnitCost(a.candidate.original) - effectiveUnitCost(b.candidate.original);
      if (Math.abs(unitDiff) > 0.001) {
        return unitDiff;
      }

      return a.candidate.original.precio - b.candidate.original.precio;
    });

    const best = scored[0]!.candidate;
    const rest = scored
      .slice(1)
      .map((s) => s.candidate)
      .sort((a, b) => a.original.precio - b.original.precio);

    return { best, rest };
  }

  private buildComparisonGroup(
    bucket: NormalizedProduct[],
    index: number,
    requestedPackQty?: number
  ): ComparisonGroup {
    const byStore = new Map<StoreId, NormalizedProduct[]>();
    for (const entry of bucket) {
      const store = entry.original.tienda;
      const list = byStore.get(store) ?? [];
      list.push(entry);
      byStore.set(store, list);
    }

    const storeCount = byStore.size;
    const isExclusive = storeCount === 1;

    const ofertas: Partial<Record<StoreId, Product>> = {};
    const alternativas: Partial<Record<StoreId, Product[]>> = {};
    const selectedEntries: NormalizedProduct[] = [];

    for (const [store, storeItems] of byStore.entries()) {
      const otherStoreItems = bucket.filter((b) => b.original.tienda !== store);
      const { best, rest } = this.selectBestCandidateForStore(
        storeItems,
        otherStoreItems,
        requestedPackQty
      );

      ofertas[store] = {
        ...best.original,
        esExclusivo: isExclusive,
      };
      selectedEntries.push(best);

      if (rest.length > 0) {
        alternativas[store] = rest.map((r) => ({
          ...r.original,
          esExclusivo: isExclusive,
        }));
      }
    }

    const offerList = Object.values(ofertas).filter((p): p is Product => p !== undefined);

    const validPriced = offerList.filter((p) => p.precio > 0);
    const availablePriced = validPriced.filter((p) => p.disponible);
    const pool =
      availablePriced.length > 0
        ? availablePriced
        : validPriced.length > 0
          ? validPriced
          : offerList;

    const cheapestTotal = pool.reduce((best, current) =>
      current.precio < best.precio ? current : best
    );

    const effectiveQuantities = new Set(offerList.map((p) => p.cantidadEmpaque ?? 1));
    const hasAnyMultiPack = offerList.some((p) => (p.cantidadEmpaque ?? 1) > 1);
    const presentacionesMixtas = hasAnyMultiPack && effectiveQuantities.size > 1;

    let mejorPrecioUnitario: ComparisonGroup['mejorPrecioUnitario'];
    if (hasAnyMultiPack && pool.length > 0) {
      const cheapestUnit = pool.reduce((best, current) =>
        effectiveUnitCost(current) < effectiveUnitCost(best) ? current : best
      );
      const qty =
        cheapestUnit.cantidadEmpaque && cheapestUnit.cantidadEmpaque > 1
          ? cheapestUnit.cantidadEmpaque
          : 1;
      mejorPrecioUnitario = {
        tienda: cheapestUnit.tienda,
        precioUnitario: Math.round((cheapestUnit.precio / qty) * 100) / 100,
        cantidadEmpaque: qty,
        precioPaquete: cheapestUnit.precio,
      };
    }

    const primaryEntry = selectedEntries[0] ?? bucket[0]!;
    const resolvedBrand = selectedEntries.find((b) => b.marca)?.marca;
    const resolvedMedida = selectedEntries.find((b) => b.medida)?.medida;
    const resolvedUnidad = selectedEntries.find((b) => b.unidad)?.unidad;
    const resolvedCode = selectedEntries.find((b) => b.codigoFabricante)?.codigoFabricante;

    return {
      id: `grp-${primaryEntry.original.tienda}-${primaryEntry.original.sku || index}`,
      nombreNormalizado: primaryEntry.original.nombre,
      codigoFabricante: resolvedCode,
      marca: resolvedBrand,
      medida: resolvedMedida,
      unidad: resolvedUnidad,
      ofertas,
      alternativas: Object.keys(alternativas).length > 0 ? alternativas : undefined,
      presentacionesMixtas: presentacionesMixtas || undefined,
      mejorPrecio: {
        tienda: cheapestTotal.tienda,
        precio: cheapestTotal.precio,
      },
      mejorPrecioUnitario,
      esExclusivo: isExclusive,
      tiendaUnica: isExclusive ? primaryEntry.original.tienda : undefined,
    };
  }
}