import type { Product } from '../../shared/types';

export interface NormalizedProduct {
  original: Product;
  normalizedName: string;
  coreTitle: string;
  descriptorTokens: string[];
  marca?: string;
  medida?: string;
  unidad?: string;
  sistemaMedida?: 'sae' | 'mm';
  longitud?: string;
  voltaje?: string;
  pesoGramos?: number;
  volumenMl?: number;
  potencia?: string;
  capacitancia?: string;
  fuerzaLbs?: string;
  codigoTecnico?: string;
  material?: string;
  perfil?: string;
  mecanismo?: string;
  cedula?: string;
  grano?: string;
  polos?: string;
  amperaje?: string;
  calibreAwg?: string;
  angulo?: string;
  temperaturaLuz?: string;
  acabadoColor?: string;
  cantidadEmpaque?: number;
  codigoFabricante?: string;
  esRepuesto: boolean;
  headNoun?: string;
  forTargetTokens: string[];
}

const KNOWN_BRANDS: readonly string[] = [
  'WORKPRO',
  'EMTOP',
  'TOTAL',
  'INGCO',
  'TRUPER',
  'PRETUL',
  'STANLEY',
  'DEWALT',
  'MILWAUKEE',
  'MAKITA',
  'BOSCH',
  'BLACK+DECKER',
  'BLACK & DECKER',
  'BLACK AND DECKER',
  'DAEWOO',
  'MIBRO',
  'KNIGHT',
  'BELLOTA',
  'NORTON',
  'FANDELI',
  'ABRACOL',
  'KUALOX',
  'TACTIX',
  'CRAFTSMAN',
  'EINHELL',
  'KARCHER',
  'HILTI',
  'DREMEL',
  'SKIL',
  'METABO',
  'RYOBI',
  'LUSQTOFF',
  'IRWIN',
  'URREA',
  'KLEIN TOOLS',
  'LENOX',
  'KRINO',
  '3M',
  'SIKA',
  'ABRO',
  'LOCTITE',
  'WD-40',
  'HENKEL',
  'PERMATEX',
  'SISTA',
  'SOUDAL',
  'LANCO',
  'SUR',
  'COMEX',
  'RUST-OLEUM',
  'RUST OLEUM',
  'BTICINO',
  'LEGRAND',
  'SCHNEIDER',
  'SQUARE D',
  'EATON',
  'CUTLER-HAMMER',
  'CUTLER HAMMER',
  'STECK',
  'PHILIPS',
  'SYLVANIA',
  'ECOMAX',
  'ECOPLUS',
  'CONDUCEN',
  'TECNOLITE',
  'BLUMENAU',
  'HAVELLS',
  'EAGLE',
  'KOLTZ',
  'VOLTECK',
  'VOLTEK',
  'TESA',
  'GARLOCK',
  'COFLEX',
  'PFISTER',
  'PRICE PFISTER',
  'MOEN',
  'DELTA',
  'KOHLER',
  'AMERICAN STANDARD',
  'HELVEX',
  'HANSGROHE',
  'CORONA',
  'FV',
  'ROTOPLAS',
  'DURMAN',
  'AMANCO',
  'PAVCO',
  'TUBOTEC',
  'PCP',
  'SIRENA',
  'FACENIL',
  'CARMIOL',
  'PLYCEM',
  'CEMEX',
  'HOLCIM',
  'INTACO',
  'YALE',
  'KWIKSET',
  'GEO',
  'CISA',
  'FANAL',
  'HERMEX',
  'MASTERLOCK',
  'MASTER LOCK',
  'MASTER LOK',
  'DELTA PLUS',
  'PYRAMEX',
  'LINCOLN',
  'FIERO',
  'GROSSOR',
  'LEO',
  'PEDROLLO',
  'EVANS',
  'PRIME',
  'NOVA',
  'SKF',
  'FOSET',
  'VEKER',
];

function canonicalBrand(raw: string): string {
  const upper = stripAccents(raw).trim().toUpperCase().replace(/CK/g, 'K');
  if (
    upper === 'BLACK & DEKER' ||
    upper === 'BLACK AND DEKER' ||
    upper === 'BLACK + DEKER' ||
    upper === 'BLACK+DEKER'
  ) {
    return 'BLACK+DECKER';
  }
  if (upper === 'RUST OLEUM') return 'RUST-OLEUM';
  if (upper === 'CUTLER HAMMER' || upper === 'CUTLER-HAMMER') return 'EATON';
  if (upper === 'VOLTEK' || upper === 'VOLTECK') return 'VOLTECK';
  if (upper === 'PRICE PFISTER') return 'PFISTER';
  if (upper === 'MASTER LOK' || upper === 'MASTER LOCK') return 'MASTERLOCK';
  return upper;
}

export const KNOWN_BRAND_SET = new Set(KNOWN_BRANDS.map((b) => canonicalBrand(b)));

const BRAND_PATTERNS: ReadonlyArray<{ canonical: string; regex: RegExp }> = KNOWN_BRANDS.map(
  (brand) => {
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return {
      canonical: canonicalBrand(brand),
      regex: new RegExp(`(?:^|[^A-Z0-9])${escaped}(?:$|[^A-Z0-9])`),
    };
  }
);

const IGNORED_BRANDS = new Set([
  'GENERICO',
  'GENERICA',
  'N/A',
  'SIN MARCA',
  'FERRETERIA EPA',
  'VARIOS',
  'OTROS',
  'UNIVERSAL DE TORNILLOS',
  'MEGA LINEAS SA',
  'PROSTRUT EMT',
]);

const STANDARD_CODE_BLACKLIST = new Set([
  'SCH40',
  'SCH80',
  'SDR13',
  'SDR17',
  'SDR26',
  'SDR32',
  'NEMA1',
  'NEMA3',
  'NEMA3R',
  'AWG10',
  'AWG12',
  'AWG14',
  'AWG16',
  'ASTM',
  'ANSI',
  'DIN8039',
  'EN388',
  'IP44',
  'IP65',
  'IP66',
  'WD40',
  'WD-40',
  '3000K',
  '4000K',
  '4100K',
  '6000K',
  '6500K',
  'CAT5E',
  'CAT6',
  'CAT6A',
]);

const STOP_WORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'para',
  'en',
  'por',
  'y',
  'a',
  'un',
  'una',
  'tipo',
  'uso',
  'ud',
  'uds',
  'unid',
  'unidad',
  'unidades',
  'pieza',
  'piezas',
  'pza',
  'pzas',
  'paquete',
  'caja',
  'bolsa',
  'juego',
  'set',
  'retencion',
]);

const UNIT_WORDS = new Set([
  'oz',
  'onza',
  'onzas',
  'pulg',
  'pulgada',
  'pulgadas',
  'in',
  'ft',
  'pie',
  'pies',
  'mm',
  'cm',
  'm',
  'mts',
  'metros',
  'metro',
  'kg',
  'g',
  'gr',
  'gramos',
  'lb',
  'lbs',
  'ml',
  'l',
  'lt',
  'lts',
  'gal',
  'galon',
  'galones',
  'w',
  'v',
  'hp',
  'nm',
  'ah',
  'cc',
  'kw',
  'uf',
  'grados',
]);

const COLOR_FINISH_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bdorad[ao]\b/, 'dorado'],
  [/\bnegr[ao]\b/, 'negro'],
  [/\bblanc[ao]\b/, 'blanco'],
  [/\bazul\b/, 'azul'],
  [/\broj[ao]\b/, 'rojo'],
  [/\bverde\b/, 'verde'],
  [/\bamarill[ao]\b/, 'amarillo'],
  [/\bgris\b/, 'gris'],
  [/\bcafe\b/, 'cafe'],
  [/\bbeige\b/, 'beige'],
  [/\btransparente\b/, 'transparente'],
  [/\bcromad[ao]\b/, 'cromado'],
  [/\bsatinad[ao]\b/, 'satinado'],
  [/\bniquelad[ao]\b/, 'niquelado'],
  [/\bbronce\b/, 'bronce'],
  [/\blaton\b/, 'laton'],
  [/\balmendra\b/, 'almendra'],
  [/\bmarfil\b/, 'marfil'],
];

const TOOL_MM_TO_INCH: Record<string, string> = {
  '100': '4',
  '115': '4-1/2',
  '125': '5',
  '150': '6',
  '180': '7',
  '200': '8',
  '230': '9',
  '250': '10',
  '300': '12',
  '350': '14',
  '400': '16',
  '450': '18',
  '500': '20',
  '600': '24',
};

const PLUMBING_MM_TO_INCH: Record<string, string> = {
  '6': '1/4',
  '9.5': '3/8',
  '10': '3/8',
  '12': '1/2',
  '12.7': '1/2',
  '13': '1/2',
  '16': '5/8',
  '19': '3/4',
  '20': '3/4',
  '25': '1',
  '25.4': '1',
  '32': '1-1/4',
  '38': '1-1/2',
  '40': '1-1/2',
  '50': '2',
  '50.8': '2',
  '63': '2-1/2',
  '65': '2-1/2',
  '75': '3',
  '76': '3',
  '100': '4',
  '150': '6',
};

const HARDWARE_MM_TO_INCH: Record<string, string> = {
  '3': '1/8',
  '3.2': '1/8',
  '4.8': '3/16',
  '5': '3/16',
  '6': '1/4',
  '6.35': '1/4',
  '6.5': '1/4',
  '8': '5/16',
  '9.5': '3/8',
  '10': '3/8',
  '11': '7/16',
  '12': '1/2',
  '12.7': '1/2',
  '13': '1/2',
  '16': '5/8',
  '19': '3/4',
  '20': '3/4',
  '22': '7/8',
  '25': '1',
  '25.4': '1',
  '32': '1-1/4',
  '38': '1-1/2',
  '40': '1-1/2',
  '50': '2',
  '50.8': '2',
  '63': '2-1/2',
  '65': '2-1/2',
  '75': '3',
  '76': '3',
  '100': '4',
  '115': '4-1/2',
  '125': '5',
  '150': '6',
  '180': '7',
  '200': '8',
  '230': '9',
  '250': '10',
  '300': '12',
  '350': '14',
  '400': '16',
  '450': '18',
  '500': '20',
  '600': '24',
};

const HAND_TOOL_OR_BLADE_PATTERN =
  /\b(?:hoja|segueta|alicate|pinza|llave|disco|lima|prensa|nivel|escuadra|serrucho|formon|cincel|desarmador|destornillador|martillo|broca)\b/;

const PLUMBING_CONTEXT_PATTERN =
  /\b(?:tubo|tuberia|codo|tee|yee|union|acople|adaptador|reduccion|tapon|valvula|llave\s+de\s+paso|pvc|cpvc|manguera)\b/;

const STRICT_METRIC_CONTEXT_PATTERN =
  /\b(?:milimetric[ao]s?|metric[ao]s?|candado|ceramica|porcelanato|azulejo|vidrio|lamina|calibre|espesor)\b|\bm\d{1,2}\b/;

export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Normaliza comas decimales, fracciones mixtas pegadas, equivalencias duales métrico/imperial
 * y sufijos promocionales antes de tokenizar.
 */
export function normalizeFractionsInText(text: string): string {
  let out = text
    // Paso 0: Normalizar comas decimales (0,5 -> 0.5; 9,5 -> 9.5) antes de limpiar puntuación
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // Eliminar badge "+ Pro" / "+ Pro Garden" de El Lagar
    .replace(/\s*\+\s*pro(?:\s+garden)?\b/gi, '')
    .replace(/\bsdr\s*-?\s*(13|32)\.5\b/gi, 'sdr$1.5')
    // Fracciones mixtas separadas por guion con espacios (1 - 1/2" -> 1-1/2", 1 - 1/4" -> 1-1/4")
    .replace(
      /(?<!#)\b([1-9])\s*-\s*(1\/2|1\/4|3\/4|1\/8|3\/8|5\/8|7\/8)(?=\s*(?:"|pulg))/gi,
      '$1-$2'
    )
    // Fracciones mixtas pegadas o con espacio (11/2" -> 1-1/2", 21/2" -> 2-1/2", 41/2" -> 4-1/2")
    .replace(/(?<!#)\b([1-9])(1\/2|1\/4|3\/4|1\/8|3\/8|5\/8|7\/8)(?=\s*(?:"|pulg))/gi, '$1-$2')
    .replace(
      /(?<!#)\b([1-9])\s+(1\/2|1\/4|3\/4|1\/8|3\/8|5\/8|7\/8)(?=\s*(?:"|pulg))/gi,
      (full, whole: string, frac: string, offset: number, source: string) => {
        const prefix = source.slice(0, offset).trimEnd();
        const lastBoundary = Math.max(
          prefix.lastIndexOf(' '),
          prefix.lastIndexOf('\t'),
          prefix.lastIndexOf('(')
        );
        const prevWord = stripAccents(prefix.slice(lastBoundary + 1))
          .toLowerCase()
          .replace(/[^a-z0-9#]/g, '');
        if (
          /^(?:item|no|nro|num|numero|tipo|grado|paso|lote|grupo|serie|modelo|categoria|clase|nivel|fase|parte|zona|polo|polos|fuerza|sombra|cat|linea)$/.test(
            prevWord
          ) ||
          prevWord.startsWith('#')
        ) {
          return full;
        }
        return `${whole}-${frac}`;
      }
    )
    // Decimales equivalentes a fracciones comerciales en HP, pulgadas o galones
    .replace(/\b0\.5(?=\s*(?:hp|"|pulg|gal))/gi, '1/2')
    .replace(/\b0\.25(?=\s*(?:hp|"|pulg|gal))/gi, '1/4')
    .replace(/\b0\.75(?=\s*(?:hp|"|pulg|gal))/gi, '3/4')
    .replace(/\b([1-9])\.5(?=\s*(?:hp|"|pulg))/gi, '$1-1/2')
    // Colapsar dimensiones compuestas duales (con o sin paréntesis y con comilla opcional en el primer factor):
    // "12 x 50 mm (1/2" x 2")" o "12 x 50 mm 1/2" x 2"" -> "1/2 x 2 pulg "
    .replace(
      /\b\d+(?:\.\d+)?\s*x\s*\d+(?:\.\d+)?\s*mm\s*\(?\s*(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg(?:adas?)?)?\s*x\s*(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg(?:adas?)?)(?:\s*\))?/gi,
      '$1 x $2 pulg '
    )
    // Colapsar dimensiones compuestas duales inversas:
    // "1/2" x 2" (12 x 50 mm)" o "1/2" x 2" 12 x 50 mm" -> "1/2 x 2 pulg "
    .replace(
      /\b(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg(?:adas?)?)?\s*x\s*(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg(?:adas?)?)\s*\(?\s*\d+(?:\.\d+)?\s*x\s*\d+(?:\.\d+)?\s*mm(?:\s*\))?/gi,
      '$1 x $2 pulg '
    )
    // Colapsar simple dual (con o sin paréntesis): "75 mm (3")" o "12 mm 1/2"" -> "3 pulg " / "1/2 pulg "
    .replace(
      /\b\d+(?:\.\d+)?\s*mm\s*\(?\s*(\d+(?:-\d+\/\d+|\/\d+|\.\d+)?)\s*(?:"|pulg(?:adas?)?)(?:\s*\))?/gi,
      '$1 pulg '
    )
    // Colapsar simple dual inverso: "16" (400 mm)" o "3" 75 mm" -> "16 pulg " / "3 pulg "
    .replace(
      /\b(\d+(?:-\d+\/\d+|\/\d+|\.\d+)?)\s*(?:"|pulg(?:adas?)?)\s*\(?\s*\d+(?:\.\d+)?\s*mm(?:\s*\))?/gi,
      '$1 pulg '
    )
    // Colapsar simple dual cm/pulg: "23 cm (9")" -> "9 pulg ", "24 pulgadas (60 cm)" -> "24 pulg "
    .replace(
      /\b\d+(?:\.\d+)?\s*cm\s*\(?\s*(\d+(?:-\d+\/\d+|\/\d+|\.\d+)?)\s*(?:"|pulg(?:adas?)?)(?:\s*\))?/gi,
      '$1 pulg '
    )
    .replace(
      /\b(\d+(?:-\d+\/\d+|\/\d+|\.\d+)?)\s*(?:"|pulg(?:adas?)?)\s*\(?\s*\d+(?:\.\d+)?\s*cm(?:\s*\))?/gi,
      '$1 pulg '
    )
    // Colapsar longitudes duales: "5 m (16 ft)" / "5m 16ft" / "16 ft (5 m)" -> "16 ft "
    .replace(
      /\b\d+(?:\.\d+)?\s*m(?:ts|etros?)?\s*\(?\s*(\d+(?:\.\d+)?)\s*(?:ft|pies?)(?:\s*\))?/gi,
      '$1 ft '
    )
    .replace(
      /\b(\d+(?:\.\d+)?)\s*(?:ft|pies?)\s*\(?\s*\d+(?:\.\d+)?\s*m(?:ts|etros?)?(?:\s*\))?/gi,
      '$1 ft '
    )
    // Convertir dimensiones compuestas sin 'x' ("3" 6 m" -> "3" x 6 m")
    .replace(
      /\b(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg)\)?\s+(\d+(?:\.\d+)?)\s*(m|mts|metros?)\b/gi,
      '$1" x $2 $3'
    )
    // Separar dimensiones pegadas tipo 20x10 o 40mm
    .replace(/\b(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\b/gi, '$1 x $2')
    .replace(
      /\b(\d+(?:\.\d+)?)(mm|cm|m|mts|metros?|kg|gr?|ml|lt?s?|gal|ft|pies?|pulg(?:adas?)?|oz|lbs?|hp|uf|w|v)\b/gi,
      '$1 $2'
    )
    // Normalizar códigos de rodamientos 6203-2RS <-> 6203 2RS
    .replace(/\b(6\d{3})[-\s]+(2rs|rs|zz|z)\b/gi, '$1-$2');

  // En lijas, omitir la medida estándar de pliego (9" x 11" o 230 x 280 mm) para no contaminar la extracción de medida
  if (/\blija\b/i.test(stripAccents(out))) {
    out = out
      .replace(/\b9\s*(?:"|pulg(?:adas?)?)?\s*x\s*11\s*(?:"|pulg(?:adas?)?\b)/gi, ' ')
      .replace(/\b230\s*x\s*280\s*mm\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return out;
}

function canonicalizeHardwareSynonyms(text: string): string {
  return text
    .replace(/\blavamanos\b/g, 'lavatorio')
    .replace(/\bcachera\b/g, 'grifo')
    .replace(/\btirros?\b/g, 'masking tape')
    .replace(/\bmasking\s+tape\b/g, '__masking_tape__')
    .replace(/\btape(?:\s+electrico|\s+aislante)?\b/g, 'cinta aislante')
    .replace(/__masking_tape__/g, 'masking tape')
    .replace(/\bflexometro\b/g, 'cinta metrica')
    .replace(/\bcacha\b/g, 'mango')
    .replace(/\btuberia\b/g, 'tubo')
    .replace(/\bdeformad[ao]\b/g, 'corrugada')
    .replace(/\bcarpintero\b/g, 'metalica')
    .replace(/\bpunta\b/g, 'hexagonal')
    .replace(/\bpistola\s+(?:de\s+)?calafateo\b/g, 'pistola de silicon')
    .replace(/\bllave\s+(?:francesa|perica)(?:\s+ajustable)?\b/g, 'llave ajustable')
    .replace(/\bcapacitor\s+(?:de\s+)?(?:arranque|marcha)\b/g, 'capacitor')
    .replace(/\bcanaleta\s+plastic[ao]\b/g, 'canaleta pvc')
    .replace(/\btricloro\b/g, 'cloro')
    .replace(/\bcat(?:egoria)?\s*-?\s*6a?\b/g, 'cat6')
    .replace(/\bcat(?:egoria)?\s*-?\s*5e\b/g, 'cat5e')
    .replace(/\be(6010|6011|6013|7018|7024|308l)\b/g, '$1')
    .replace(/\bcheck\b/g, 'cheque')
    .replace(/\b(pvc|cpvc)\s+agua\s+fria\b/g, '$1')
    .replace(/\bagua\s+fria\s+(pvc|cpvc)\b/g, '$1')
    .replace(/\b1000\s*g(?:ramos?)?\b/g, '1 kg')
    .replace(/\b1000\s*ml\b/g, '1 l')
    .replace(/\bpies?\b/g, 'ft')
    .replace(/\bgrados?\b/g, '°')
    .replace(/\bmetros?\b/g, 'm')
    .replace(/\bmts\b/g, 'm')
    .replace(/\bonzas?\b/g, 'oz')
    .replace(/\bpulgadas?\b/g, 'pulg');
}

export function normalizeBaseText(text: string): string {
  const pre = canonicalizeHardwareSynonyms(normalizeFractionsInText(stripAccents(text)).toLowerCase());
  return pre
    .replace(/"/g, ' pulg ')
    .replace(/°/g, ' grados ')
    .replace(/ck/g, 'k')
    .replace(/[()[\],;:!?·]/g, ' ')
    .replace(/(?<![0-9])\//g, ' ')
    .replace(/\/(?![0-9])/g, ' ')
    .replace(/\badhesiv[ao]\b/g, 'adhesiva')
    .replace(/\belectric[ao]\b/g, 'electrica')
    .replace(/\bmetalic[ao]\b/g, 'metalica')
    .replace(/\bplastic[ao]\b/g, 'plastica')
    .replace(/\bhidraulic[ao]\b/g, 'hidraulica')
    .replace(/\bgalvanizad[ao]\b/g, 'galvanizada')
    .replace(/\bcromad[ao]\b/g, 'cromada')
    .replace(/\bsatinad[ao]\b/g, 'satinada')
    .replace(/\bsolid[ao]\b/g, 'solida')
    .replace(/\brigid[ao]\b/g, 'rigida')
    .replace(/\bblanc[ao]\b/g, 'blanco')
    .replace(/\bnegr[ao]\b/g, 'negro')
    .replace(/\broj[ao]\b/g, 'rojo')
    .replace(/\bamarill[ao]\b/g, 'amarillo')
    .replace(/\bdorad[ao]\b/g, 'dorado')
    .replace(/\bniquelad[ao]\b/g, 'niquelado')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractBrand(rawName: string, explicitBrand?: string): string | undefined {
  const upperName = stripAccents(rawName)
    .toUpperCase()
    .replace(/BLACK\s*\+\s*DECKER/g, 'BLACK+DECKER')
    .replace(/\b(?:EXTENSION|LARGO|ANCHO|ALTURA|PESO|CAPACIDAD|APERTURA|CIERRE)\s+TOTAL\b/g, ' ');

  for (const { canonical, regex } of BRAND_PATTERNS) {
    if (regex.test(upperName)) {
      return canonical;
    }
  }

  if (explicitBrand && explicitBrand.trim()) {
    const cleanExplicit = canonicalBrand(explicitBrand);
    if (!IGNORED_BRANDS.has(cleanExplicit)) {
      return cleanExplicit;
    }
  }

  return undefined;
}

export function extractTechnicalSpecs(rawName: string): {
  voltaje?: string;
  pesoGramos?: number;
  volumenMl?: number;
  potencia?: string;
  capacitancia?: string;
  fuerzaLbs?: string;
  codigoTecnico?: string;
  material?: string;
  perfil?: string;
  mecanismo?: string;
  cedula?: string;
  grano?: string;
  polos?: string;
  amperaje?: string;
  calibreAwg?: string;
  angulo?: string;
  temperaturaLuz?: string;
  acabadoColor?: string;
} {
  const text = canonicalizeHardwareSynonyms(
    normalizeFractionsInText(stripAccents(rawName)).toLowerCase()
  );

  // Voltaje nominal (110V/115V/120V/125V -> 120v; 220V/240V -> 220v; 370/440V -> 440v)
  let voltaje: string | undefined;
  const dualCapVolt = text.match(/\b370\s*[/-]\s*440\s*v\b/);
  if (dualCapVolt) {
    voltaje = '440v';
  } else {
    const hasVoltageRange = /\b\d{2,3}\s*-\s*\d{2,3}\s*v\b/.test(text);
    if (!hasVoltageRange) {
      const voltMatch = text.match(
        /\b(110|115|120|125|220|230|240|370|440|12|24|48)\s*v(?:olt(?:s|ios?)?)?\b/
      );
      if (voltMatch && voltMatch[1]) {
        const v = Number(voltMatch[1]);
        if (v >= 110 && v <= 125) voltaje = '120v';
        else if (v >= 220 && v <= 240) voltaje = '220v';
        else voltaje = `${v}v`;
      }
    }
  }

  // Peso explícito en gramos
  let pesoGramos: number | undefined;
  const kgMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:kg|kilos?|kilogramos?)\b/);
  if (kgMatch && kgMatch[1]) {
    pesoGramos = Math.round(Number(kgMatch[1]) * 1000);
  } else {
    const gMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:g|gr|gramos?)\b/);
    if (gMatch && gMatch[1]) {
      pesoGramos = Math.round(Number(gMatch[1]));
    } else {
      const lbWeightMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:lb|libras?)\b/);
      if (
        lbWeightMatch &&
        lbWeightMatch[1] &&
        !/\b(?:cerradura|magnetica|electroiman|retencion)\b/.test(text)
      ) {
        pesoGramos = Math.round(Number(lbWeightMatch[1]) * 454);
      }
    }
  }

  // Volumen explícito en ml (cubeta, galón, cuarto de galón, litros, ml)
  let volumenMl: number | undefined;
  if (/\b(?:cubeta|balde)\b/.test(text)) {
    volumenMl = 18925;
  } else if (
    /\b(?:1\/4\s*(?:gal|galon(?:es)?)|(?:un\s+)?cuarto(?:\s+(?:de\s+)?gal(?:on)?)?)\b(?!\s+de\s+bano)/.test(
      text
    )
  ) {
    volumenMl = 946;
  } else {
    const fracGalMatch = text.match(/\b1\/(2|8|16|32)\s*(?:gal|galon(?:es)?)\b/);
    if (fracGalMatch && fracGalMatch[1]) {
      volumenMl = Math.round(3785 / Number(fracGalMatch[1]));
    } else {
      const galMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:gal|galon(?:es)?)\b/);
      if (galMatch && galMatch[1]) {
        volumenMl = Math.round(Number(galMatch[1]) * 3785);
      } else {
        const lMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:l|lt|lts|litros?)\b/);
        if (lMatch && lMatch[1]) {
          volumenMl = Math.round(Number(lMatch[1]) * 1000);
        } else {
          const mlMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:ml|mililitros?|cc|cm3)\b/);
          if (mlMatch && mlMatch[1]) {
            volumenMl = Math.round(Number(mlMatch[1]));
          }
        }
      }
    }
  }

  // Potencia (HP / W / kW)
  let potencia: string | undefined;
  const hpMatch = text.match(/\b(\d+(?:\/\d+|\.\d+)?)\s*hp\b/);
  if (hpMatch && hpMatch[1]) {
    potencia = `${hpMatch[1]}hp`;
  } else {
    const kwMatch = text.match(/\b(\d+(?:\.\d+)?)\s*kw\b/);
    if (kwMatch && kwMatch[1]) {
      potencia = `${kwMatch[1]}kw`;
    } else {
      const wMatch = text.match(/\b(\d+(?:\.\d+)?)\s*w(?:atts?)?\b/);
      if (wMatch && wMatch[1]) {
        potencia = `${wMatch[1]}w`;
      }
    }
  }

  // Capacitancia (uF)
  let capacitancia: string | undefined;
  const ufMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:uf|µf|microfaradios?)\b/);
  if (ufMatch && ufMatch[1]) {
    capacitancia = `${ufMatch[1]}uf`;
  }

  // Fuerza de retención (lbs en cerraduras electromagnéticas)
  let fuerzaLbs: string | undefined;
  if (/\b(?:cerradura|magnetica|electroiman|retencion)\b/.test(text)) {
    const lbsMatch = text.match(/\b(\d{2,4})\s*lbs?\b/);
    if (lbsMatch && lbsMatch[1]) {
      fuerzaLbs = `${lbsMatch[1]}lbs`;
    }
  }

  // Códigos técnicos específicos (electrodos 6013/7018, balineras 6203/6204, sombra #11/11, fuerza #3/3)
  let codigoTecnico: string | undefined;
  const electrodeMatch = text.match(/\b(6010|6011|6013|7018|7024|308l)\b/);
  const bearingMatch = text.match(/\b(6\d{3})(?:-(2rs|rs|zz|z))?\b/);
  if (electrodeMatch && electrodeMatch[1]) {
    codigoTecnico = electrodeMatch[1];
  } else if (bearingMatch && bearingMatch[1]) {
    codigoTecnico = bearingMatch[1];
  } else if (
    /\b(?:careta|vidrio|lente|soldar|sombra|cierrapuertas|brazo\s+hidraulico|fuerza)\b/.test(text)
  ) {
    const hashNum =
      text.match(/\b(?:sombra|fuerza|grado)\s*#?\s*(\d{1,2})\b/) ?? text.match(/#(\d{1,2})\b/);
    if (hashNum && hashNum[1]) {
      codigoTecnico = `#${hashNum[1]}`;
    }
  }

let material: string | undefined;
  if (/\bcpvc\b/.test(text)) {
    material = 'cpvc';
  } else if (/\bpvc\b/.test(text)) {
    material = 'pvc';
  } else if (/\bhg\b|\bhierro\s+galvanizado\b/.test(text)) {
    material = 'hg';
  } else if (/\bemt\b/.test(text)) {
    material = 'emt';
  } else if (/\bbronce\b/.test(text)) {
    material = 'bronce';
  } else if (/\blaton\b/.test(text)) {
    material = 'laton';
  } else if (/\binoxidable\b/.test(text)) {
    material = 'inoxidable';
  } else if (/\baluminio\b/.test(text)) {
    material = 'aluminio';
  } else if (/\bespuma\b/.test(text)) {
    material = 'espuma';
  } else if (/\bplastic[ao]\b/.test(text)) {
    material = 'plastico';
  } else if (/\bmetalic[ao]\b/.test(text)) {
    material = 'metalico';
  }

  let perfil: string | undefined;
  if (/\b(?:corrugad[ao]|deformad[ao])\b/.test(text)) {
    perfil = 'corrugada';
  } else if (/\bcuadrad[ao]\b/.test(text)) {
    perfil = 'cuadrada';
  } else if (/\b(?:redond[ao]|lis[ao])\b/.test(text)) {
    perfil = 'redonda';
  }

  let mecanismo: string | undefined;
  if (/\b(?:magnetico|magnetica|iman)\b/.test(text)) {
    mecanismo = 'magnetico';
  } else if (/\bcuna\b/.test(text)) {
    mecanismo = 'cuna';
  } else if (/\bresorte\b/.test(text)) {
    mecanismo = 'resorte';
  }

  let cedula: string | undefined;
  const schMatch = text.match(/\bsch\s*-?\s*(40|80)\b/);
  if (schMatch && schMatch[1]) {
    cedula = `sch${schMatch[1]}`;
  } else {
    const sdrMatch = text.match(/\bsdr\s*-?\s*(13\.5|17|26|32\.5)\b/);
    if (sdrMatch && sdrMatch[1]) {
      cedula = `sdr${sdrMatch[1]}`;
    }
  }

  let grano: string | undefined;
  if (/\blija\b/.test(text)) {
    const gritMatch = text.match(/(?:#|grano\s*(?:de\s*)?)(\d{2,4})\b/);
    if (gritMatch && gritMatch[1]) {
      grano = gritMatch[1];
    }
  }

  let polos: string | undefined;
  let amperaje: string | undefined;
  const breakerComboMatch = text.match(
    /(?<![/"\d])\b([1-3])\s*x\s*(\d{1,3})\s*a(?:mp(?:erios?)?)?\b/
  );
  if (breakerComboMatch && breakerComboMatch[1] && breakerComboMatch[2]) {
    polos = breakerComboMatch[1];
    amperaje = breakerComboMatch[2];
  } else {
    const poleMatch = text.match(/\b([1-4])\s*polos?\b/);
    if (poleMatch && poleMatch[1]) {
      polos = poleMatch[1];
    }
    const ampMatch = text.match(
      /\b(\d{1,3})(?:a(?:mp(?:erios?)?)?|\s+(?:amp(?:erios?)?|a(?=\s*(?:$|[,;)/]|\d+\s*v\b))))\b/
    );
    if (ampMatch && ampMatch[1]) {
      amperaje = ampMatch[1];
    }
  }

  let calibreAwg: string | undefined;
  const awgExplicitMatch = text.match(
    /\b(?:awg\s*#?\s*|#)(\d{1,2}(?:-\d{1,2})?)\s*awg\b|\bawg\s*#?\s*(\d{1,2})\b/
  );
  if (awgExplicitMatch) {
    calibreAwg = awgExplicitMatch[1] || awgExplicitMatch[2];
  } else if (/\b(?:cable|alambre|cordon|thhn|tsj|spt|terminal)\b/.test(text)) {
    const wireHashMatch = text.match(/#(\d{1,2})\b(?!\s*x\b)/);
    if (wireHashMatch && wireHashMatch[1]) {
      calibreAwg = wireHashMatch[1];
    }
  }

  let angulo: string | undefined;
  const angleMatch = text.match(/\b(22\.5|45|90)\s*(?:°|grados?)\b/);
  if (angleMatch && angleMatch[1]) {
    angulo = angleMatch[1];
  } else if (/\b(?:codo|curva|tee|yee)\b/.test(text)) {
    const bareAngleMatch = text.match(
      /\b(?:x\s*)?(22\.5|45|90)\b(?!\s*(?:mm|cm|m\b|pulg|"|\/|a\b|v\b|w\b|k\b|psi))/
    );
    if (bareAngleMatch && bareAngleMatch[1]) {
      angulo = bareAngleMatch[1];
    }
  }

  let temperaturaLuz: string | undefined;
  if (/\b(?:luz\s+|blanc[ao]\s+)?calid[ao]\b|\b(?:2700|3000)\s*k\b/.test(text)) {
    temperaturaLuz = 'calida';
  } else if (/\b(?:luz\s+|blanc[ao]\s+)?neutr[ao]\b|\b(?:4000|4100)\s*k\b/.test(text)) {
    temperaturaLuz = 'neutra';
  } else if (
    /\b(?:luz\s+|blanc[ao]\s+)?fri[ao]\b|\bluz\s+(?:dia|blanca)\b|\b(?:5000|6000|6500)\s*k\b/.test(
      text
    )
  ) {
    temperaturaLuz = 'fria';
  }

  let acabadoColor: string | undefined;
  for (const [pattern, canonical] of COLOR_FINISH_MAP) {
    if (pattern.test(text)) {
      acabadoColor = canonical;
      break;
    }
  }

  return {
    voltaje,
    pesoGramos,
    volumenMl,
    potencia,
    capacitancia,
    fuerzaLbs,
    codigoTecnico,
    material,
    perfil,
    mecanismo,
    cedula,
    grano,
    polos,
    amperaje,
    calibreAwg,
    angulo,
    temperaturaLuz,
    acabadoColor,
  };
}

export function extractPackQuantity(rawName: string): number | undefined {
  const text = canonicalizeHardwareSynonyms(
    normalizeFractionsInText(stripAccents(rawName)).toLowerCase()
  );

  const explicitUnitSuffix = text.match(
    /\b(\d{1,5})\s*(?:uds?|unid(?:ades)?|un\b|piezas?|pzas?|por\s+paquete)\b/
  );
  if (explicitUnitSuffix && explicitUnitSuffix[1]) {
    const qty = Number(explicitUnitSuffix[1]);
    if (Number.isInteger(qty) && qty >= 2) return qty;
  }

  const containerSuffix = text.match(/\b(\d{1,5})\s*(?:paquetes?|cajas?|bolsas?)\b/);
  if (containerSuffix && containerSuffix[1]) {
    const qty = Number(containerSuffix[1]);
    if (Number.isInteger(qty) && qty >= 2) return qty;
  }

  const prefixMatch = text.match(
    /(?:\bc\/|(?:caja|bolsa|paquete|pack|blister|estuche)\s*(?:x|de|con)?\s*)(\d{1,5})(?!\s*(?:mm|cm|m\b|mts|pulg|"|oz|lb|kg|g\b|ml|l\b|w\b|v\b))/
  );
  if (prefixMatch && prefixMatch[1]) {
    const qty = Number(prefixMatch[1]);
    if (Number.isInteger(qty) && qty >= 2) return qty;
  }

  return undefined;
}

export function extractRequestedPackQuantity(query?: string): number | undefined {
  if (!query || !query.trim()) return undefined;

  const explicit = extractPackQuantity(query);
  if (explicit !== undefined) return explicit;

  const text = stripAccents(query).toLowerCase();
  if (
    /\b(?:electrodo|soldadura|balinera|rodamiento|lija|grano|candado|tubo|codo|disco|broca|manguera|cable|alambre|reflector|bombillo|esmeriladora|pulidora|caladora|taladro|sierra)\b/.test(
      text
    )
  ) {
    return undefined;
  }

  // Solo inferir empaque desde número sin unidad si es >= 100 (evita confundir medidas en mm como "candado 40" o "tubo 50")
  const standaloneMatch = text.match(
    /(?:^|\s)(?:x\s*)?(\d{3,4})(?=$|\s)(?!\s*(?:x\b|\/|mm|cm|m\b|mts|pulg|"|oz|lb|kg|g\b|ml|l\b|gal|w\b|v\b|hp))/
  );
  if (standaloneMatch && standaloneMatch[1]) {
    const rawNum = standaloneMatch[1];
    if (/^(?:6010|6011|6013|7018|7024|6\d{3})$/.test(rawNum)) {
      return undefined;
    }
    const qty = Number(rawNum);
    if (Number.isInteger(qty) && qty >= 100) return qty;
  }

  return undefined;
}

function canonicalizeUnit(rawUnit?: string): string | undefined {
  if (!rawUnit) return undefined;
  const u = stripAccents(rawUnit).trim().toLowerCase().replace(/\.$/, '');
  if (!u || u === 'unidad' || u === 'un' || u === 'pieza' || u === 'pza') return undefined;
  if (u === '"' || u === 'pulg' || u === 'pulgada' || u === 'pulgadas' || u === 'in') return 'pulg';
  if (u === 'ft' || u === 'pie' || u === 'pies') return 'ft';
  if (u === 'mm' || u === 'milimetro' || u === 'milimetros') return 'mm';
  if (u === 'cm' || u === 'centimetro' || u === 'centimetros') return 'cm';
  if (u === 'm' || u === 'mt' || u === 'mts' || u === 'metro' || u === 'metros') return 'm';
  if (
    u === 'ml' ||
    u === 'mililitro' ||
    u === 'mililitros' ||
    u === 'cc' ||
    u === 'cm3'
  ) {
    return 'ml';
  }
  if (u === 'l' || u === 'lt' || u === 'lts' || u === 'litro' || u === 'litros') return 'l';
  if (u === 'gal' || u === 'galon' || u === 'galones') return 'gal';
  if (u === 'g' || u === 'gr' || u === 'gramo' || u === 'gramos') return 'g';
  if (u === 'kg' || u === 'kilo' || u === 'kilos' || u === 'kilogramo' || u === 'kilogramos') {
    return 'kg';
  }
  if (u === 'oz' || u === 'onza' || u === 'onzas') return 'oz';
  if (u === 'lb' || u === 'libra' || u === 'libras') return 'lb';
  if (u === 'w' || u === 'watt' || u === 'watts' || u === 'vatio' || u === 'vatios') return 'w';
  if (u === 'v' || u === 'volt' || u === 'volts' || u === 'voltio' || u === 'voltios') return 'v';
  return u;
}

const TAPE_FT_TO_M: Record<string, string> = {
  '10': '3',
  '16': '5',
  '25': '7.5',
  '26': '8',
  '33': '10',
  '50': '15',
  '100': '30',
};

function canonicalizeMetrologyPair(
  rawText: string,
  medida?: string,
  unidad?: string,
  longitud?: string
): { medida?: string; unidad?: string; longitud?: string } {
  if (!medida) return { medida, unidad, longitud };

  let m = medida.trim().toLowerCase();
  let u = canonicalizeUnit(unidad);

  m = m.replace(/\b(\d+)\s+(\d+\/\d+)\b/g, '$1-$2');
  if (u === 'pulg' && m === '4.5') m = '4-1/2';

  // Equivalencia 1000 ml <-> 1 l y 1000 g <-> 1 kg
  if (u === 'l' && m === '1') {
    m = '1000';
    u = 'ml';
  } else if (u === 'kg' && m === '1') {
    m = '1000';
    u = 'g';
  }

  // Equivalencia ft <-> m en cintas métricas / flexómetros (ej. 16 ft <-> 5 m)
  if (u === 'ft' && /\b(?:cinta\s+metrica|flexometro)\b/.test(rawText) && TAPE_FT_TO_M[m]) {
    m = TAPE_FT_TO_M[m]!;
    u = 'm';
    longitud = `${m}m`;
  }

  // Equivalencia métrica <-> pulgadas en herramientas/discos, plomería y ferretería estándar
  if (u === 'mm' && !STRICT_METRIC_CONTEXT_PATTERN.test(rawText)) {
    if (HAND_TOOL_OR_BLADE_PATTERN.test(rawText) && TOOL_MM_TO_INCH[m]) {
      m = TOOL_MM_TO_INCH[m]!;
      u = 'pulg';
    } else if (PLUMBING_CONTEXT_PATTERN.test(rawText) && PLUMBING_MM_TO_INCH[m]) {
      m = PLUMBING_MM_TO_INCH[m]!;
      u = 'pulg';
    } else if (HARDWARE_MM_TO_INCH[m]) {
      m = HARDWARE_MM_TO_INCH[m]!;
      u = 'pulg';
    }
  }

  return { medida: m, unidad: u, longitud };
}

export function extractMeasurement(
  rawName: string,
  explicitMedida?: string,
  explicitUnidad?: string
): { medida?: string; unidad?: string; longitud?: string } {
  const text = canonicalizeHardwareSynonyms(
    normalizeFractionsInText(stripAccents(rawName)).toLowerCase()
  );

  if (explicitMedida && explicitMedida.trim()) {
    const cleanExplicit = canonicalizeHardwareSynonyms(
      normalizeFractionsInText(stripAccents(explicitMedida)).trim().toLowerCase()
    );
    const embeddedMatch = cleanExplicit.match(
      /^(\d+(?:-\d+\/\d+|\/\d+|\.\d+)?)\s*(?:"|pulg(?:adas?)?|in|ft|pies?|mm|cm|m|mts|metros?|ml|cc|l|lt|lts|gal|g|gr|kg|oz|lb|w|hp)?$/
    );
    if (embeddedMatch && embeddedMatch[1]) {
      const unitSuffixMatch = cleanExplicit.match(
        /("|pulg(?:adas?)?|in|ft|pies?|mm|cm|m|mts|metros?|ml|cc|l|lt|lts|gal|g|gr|kg|oz|lb|w|hp)$/
      );
      const resolvedUnit = canonicalizeUnit(unitSuffixMatch?.[1] ?? explicitUnidad);
      return canonicalizeMetrologyPair(text, embeddedMatch[1], resolvedUnit);
    }

    return canonicalizeMetrologyPair(
      text,
      cleanExplicit.replace(/\s+/g, ' '),
      canonicalizeUnit(explicitUnidad)
    );
  }

  let longitud: string | undefined;
  const meterLengthMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:m|mts|metros?)\b/);
  const cmLengthMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:cm|centimetros?)\b/);
  if (meterLengthMatch && meterLengthMatch[1]) {
    longitud = `${meterLengthMatch[1]}m`;
  } else if (cmLengthMatch && cmLengthMatch[1]) {
    longitud = `${cmLengthMatch[1]}cm`;
  }

  // 1. Reducciones de plomería: ej. 3/4" a 1/2", 1" a 1/2", 1-1/4" a 1/2"
  const reductionMatch = text.match(
    /\b(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg)?\s+a\s+(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg)\b/
  );
  if (reductionMatch && reductionMatch[1] && reductionMatch[2]) {
    return {
      medida: `${reductionMatch[1]} a ${reductionMatch[2]}`,
      unidad: 'pulg',
      longitud,
    };
  }

  // 2. Dimensiones mixtas: pulgadas x métrico (ej. 1" x 8 m, 1/2" x 13 metros, 5/16" x 65 mm)
  const mixedInchMetric = text.match(
    /(?<!#)\b(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg(?:adas)?)\s*x\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|mts|metros?)\b/
  );
  if (mixedInchMetric && mixedInchMetric[1] && mixedInchMetric[2] && mixedInchMetric[3]) {
    const first = mixedInchMetric[1].trim();
    const secondVal = mixedInchMetric[2];
    const rawUnit = mixedInchMetric[3];
    const secondUnit = rawUnit.startsWith('m') && rawUnit !== 'mm' ? 'm' : rawUnit;
    return {
      medida: `${first} pulg x ${secondVal} ${secondUnit}`,
      unidad: 'compuesta',
      longitud: secondUnit === 'm' ? `${secondVal}m` : secondUnit === 'cm' ? `${secondVal}cm` : longitud,
    };
  }

  // 3. Dimensiones compuestas en pulgadas
  const multiDimInch = text.match(
    /(?:#\s*)?\b(\d+(?:-\d+\/\d+|\/\d+)?)\s*(?:"|pulg)?\s*x\s*(\d+(?:-\d+\/\d+|\/\d+)?)(?:\s*(?:"|pulg)?\s*x\s*(\d+(?:-\d+\/\d+|\/\d+)?))?\s*(?:"|pulg(?:adas)?|in\b)/
  );
  if (multiDimInch && multiDimInch[1] && multiDimInch[2]) {
    const parts = [multiDimInch[1], multiDimInch[2], multiDimInch[3]]
      .filter((p): p is string => Boolean(p))
      .map((p) => p.trim());
    return {
      medida: parts.join(' x '),
      unidad: 'pulg',
      longitud,
    };
  }

  // 3b. Dimensiones compuestas en mm (ej. "9.5 x 150 mm" -> "3/8 x 6 pulg", "12 x 50 mm" -> "1/2 x 2 pulg")
  const multiDimMm = text.match(
    /\b(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)(?:\s*x\s*(\d+(?:\.\d+)?))?\s*mm\b/
  );
  if (multiDimMm && multiDimMm[1] && multiDimMm[2]) {
    const rawParts = [multiDimMm[1], multiDimMm[2], multiDimMm[3]].filter(
      (p): p is string => Boolean(p)
    );
    if (
      !STRICT_METRIC_CONTEXT_PATTERN.test(text) &&
      rawParts.every((p) => Boolean(HARDWARE_MM_TO_INCH[p]))
    ) {
      return {
        medida: rawParts.map((p) => HARDWARE_MM_TO_INCH[p]!).join(' x '),
        unidad: 'pulg',
        longitud,
      };
    }
    return {
      medida: rawParts.join(' x '),
      unidad: 'mm',
      longitud,
    };
  }

  // 4. Fracciones de galón explícitas (ej. 1/4 gal, 1/8 gal)
  const fracGalMatch = text.match(/\b(1\/(?:2|4|8|16|32))\s*(?:gal|galon(?:es)?)\b/);
  if (fracGalMatch && fracGalMatch[1]) {
    return {
      medida: fracGalMatch[1],
      unidad: 'gal',
      longitud,
    };
  }

  // 5. Fracción mixta, fracción simple o decimal en pulgadas (ej. 1-1/2", 1/2", 4.5")
  const singleInch = text.match(
    /(?<!#)\b(\d+-\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*(?:"|pulg(?:adas)?\b|in\b)/
  );
  if (singleInch && singleInch[1]) {
    return canonicalizeMetrologyPair(text, singleInch[1].trim(), 'pulg', longitud);
  }

  // 6. Unidades estándar con valor numérico (voltaje se maneja aparte en extractTechnicalSpecs)
  const unitPatterns: Array<{ regex: RegExp; unit: string }> = [
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:oz|onzas?)\b/, unit: 'oz' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:kg|kilos?|kilogramos?)\b/, unit: 'kg' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:g|gr|gramos?)\b/, unit: 'g' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:lb|libras?)\b/, unit: 'lb' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:mm|milimetros?)\b/, unit: 'mm' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:cm|centimetros?)\b/, unit: 'cm' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:ft|pies?)\b/, unit: 'ft' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:m|mts|metros?)\b/, unit: 'm' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:ml|mililitros?|cc|cm3)\b/, unit: 'ml' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:gal|galon(?:es)?)\b/, unit: 'gal' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:l|lt|lts|litros?)\b/, unit: 'l' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:w|watts?|vatios?)\b/, unit: 'w' },
    { regex: /\b(\d+(?:\/\d+|\.\d+)?)\s*(?:hp)\b/, unit: 'hp' },
  ];

  for (const pattern of unitPatterns) {
    const match = text.match(pattern.regex);
    if (match && match[1]) {
      return canonicalizeMetrologyPair(text, match[1], pattern.unit, longitud);
    }
  }

  return {
    medida: undefined,
    unidad: canonicalizeUnit(explicitUnidad),
    longitud,
  };
}

export function extractModelCode(rawName: string, explicitCode?: string): string | undefined {
  const cleanName = stripAccents(rawName)
    .toUpperCase()
    .replace(/\s*\+\s*PRO(?:\s+GARDEN)?\b/g, '')
    .replace(/\b(6\d{3})[-\s]+(2RS|RS|ZZ|Z)\b/g, '$1-$2');
  const tokens = cleanName.split(/[^A-Z0-9-]+/);
  const hasKnownBrand = Boolean(extractBrand(rawName));

  for (const token of tokens) {
    if (token.length < 5 || token.length > 20) continue;
    if (STANDARD_CODE_BLACKLIST.has(token)) continue;
    if (/^\d+(?:\.\d+)?(?:MM|CM|ML|GR|KG|LB|OZ|HP|KW|AH|NM|CC|VA|HZ|LM)$/.test(token)) continue;
    if (/^[1-4]X\d{1,3}A(?:MP)?$/.test(token)) continue;
    if (/^\d+(?:\.\d+)?X\d+(?:\.\d+)?(?:MM|CM|M|IN|PULG)$/.test(token)) continue;
    if (/^\d{2,3}V\d{2}HZ$/.test(token)) continue;

    const letters = (token.match(/[A-Z]/g) || []).length;
    const digits = (token.match(/[0-9]/g) || []).length;

    if (letters >= 2 && digits >= 2) {
      return token;
    }

    // Modelos numéricos con guion (ej. Yale 110-40) cuando hay marca conocida y no es rango eléctrico
    if (
      hasKnownBrand &&
      /^\d{2,4}-\d{2,4}$/.test(token) &&
      !/^(?:110|115|120|220|230|240|370|440|100)-(?:120|220|240|440|500)$/.test(token)
    ) {
      return token;
    }
  }

  if (explicitCode && explicitCode.trim().length >= 5) {
    const clean = stripAccents(explicitCode).trim().toUpperCase();
    if (STANDARD_CODE_BLACKLIST.has(clean)) return undefined;
    const isNumericOnly = /^[0-9]+$/.test(clean);
    if (!isNumericOnly || clean.length >= 8) {
      return clean;
    }
  }

  return undefined;
}

export function computeUnitPrice(precio: number, cantidadEmpaque?: number): number | undefined {
  if (!cantidadEmpaque || cantidadEmpaque <= 1 || precio <= 0) {
    return undefined;
  }
  return Math.round((precio / cantidadEmpaque) * 100) / 100;
}

function detectMeasurementSystem(
  rawName: string,
  unidad?: string
): 'sae' | 'mm' | undefined {
  const text = normalizeFractionsInText(stripAccents(rawName)).toLowerCase();
  const hasSae =
    /\bsae\b|\bpulg(?:adas?)?\b|\bfraccionari[ao]s?\b|"/.test(text) || unidad === 'pulg';
  const hasMm =
    /\bmm\b|\bmilimetric[ao]s?\b|(?<!cinta\s)\bmetric[ao]s?\b/.test(text) || unidad === 'mm';

  if (hasSae && hasMm) return undefined;
  if (hasSae) return 'sae';
  if (hasMm) return 'mm';
  return undefined;
}

const HEAD_NOUN_SKIP_WORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'en',
  'por',
  'y',
  'a',
  'un',
  'una',
  'juego',
  'set',
  'kit',
  'pack',
]);

function extractHeadNounAndTarget(
  normalizedName: string,
  brandTokens: Set<string>,
  codeLower?: string
): { headNoun?: string; forTargetTokens: string[] } {
  const tokens = normalizedName.split(' ').filter(Boolean);
  const paraIndex = tokens.indexOf('para');
  const headSlice = paraIndex > 0 ? tokens.slice(0, paraIndex) : tokens;
  const targetSlice = paraIndex >= 0 ? tokens.slice(paraIndex + 1) : [];

  let headNoun: string | undefined;
  for (const tok of headSlice) {
    if (tok.length <= 1) continue;
    if (HEAD_NOUN_SKIP_WORDS.has(tok)) continue;
    if (brandTokens.has(tok) || UNIT_WORDS.has(tok)) continue;
    if (/^[0-9#./-]+$/.test(tok)) continue;
    if (/^\d+(?:v|a|w|hp|uf|lbs)$/.test(tok)) continue;
    if (codeLower && tok === codeLower) continue;
    headNoun = tok;
    break;
  }

  const forTargetTokens = targetSlice.filter((tok) => {
    if (tok.length <= 2) return false;
    if (STOP_WORDS.has(tok) && tok !== 'caja') return false;
    if (brandTokens.has(tok) || UNIT_WORDS.has(tok)) return false;
    if (/^[0-9#./-]+$/.test(tok)) return false;
    if (codeLower && tok === codeLower) return false;
    return true;
  });

  return { headNoun, forTargetTokens };
}

export function normalizeProduct(product: Product): NormalizedProduct {
  const marca = extractBrand(product.nombre, product.marca);
  const { medida, unidad, longitud } = extractMeasurement(
    product.nombre,
    product.medida,
    product.unidad
  );
  const sistemaMedida = detectMeasurementSystem(product.nombre, unidad);
  const {
    voltaje,
    pesoGramos,
    volumenMl,
    potencia,
    capacitancia,
    fuerzaLbs,
    codigoTecnico,
    material,
    perfil,
    mecanismo,
    cedula,
    grano,
    polos,
    amperaje,
    calibreAwg,
    angulo,
    temperaturaLuz,
    acabadoColor,
  } = extractTechnicalSpecs(product.nombre);
  const cantidadEmpaque = product.cantidadEmpaque ?? extractPackQuantity(product.nombre);
  const precioUnitario = computeUnitPrice(product.precio, cantidadEmpaque);
  const codigoFabricante = extractModelCode(product.nombre, product.codigoFabricante);

  const normalizedName = normalizeBaseText(product.nombre)
    .replace(/\b(?:110|115|120|125)\s*v\b/g, '120v')
    .replace(/\b(?:220|230|240)\s*v\b/g, '220v')
    .replace(/\b370\s*[/-]\s*440\s*v\b/g, '440v')
    .replace(/\b([1-3])\s*x\s*(\d{1,3})\s*a\b/g, '$1 polo $2a')
    .replace(/\b(\d{1,3})\s*a\b/g, '$1a')
    .replace(/\s+/g, ' ')
    .trim();

  const esRepuesto = /\brepuesto\b/.test(normalizedName);

  const coreTokens = normalizedName
    .split(' ')
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

  const brandTokens = new Set(
    (marca ? normalizeBaseText(marca).split(' ') : []).filter(Boolean)
  );
  const codeLower = codigoFabricante?.toLowerCase();

  const descriptorTokens = coreTokens.filter((token) => {
    if (brandTokens.has(token)) return false;
    if (UNIT_WORDS.has(token)) return false;
    if (/^[0-9#./-]+$/.test(token)) return false;
    if (/^\d+(?:v|a|w|hp|uf|lbs)$/.test(token)) return false;
    if (codeLower && token === codeLower) return false;
    return token.length > 2;
  });

  const { headNoun, forTargetTokens } = extractHeadNounAndTarget(
    normalizedName,
    brandTokens,
    codeLower
  );

  return {
    original: {
      ...product,
      marca,
      medida,
      unidad,
      cantidadEmpaque,
      precioUnitario,
      codigoFabricante,
    },
    normalizedName,
    coreTitle: coreTokens.join(' '),
    descriptorTokens,
    marca,
    medida,
    unidad,
    sistemaMedida,
    longitud,
    voltaje,
    pesoGramos,
    volumenMl,
    potencia,
    capacitancia,
    fuerzaLbs,
    codigoTecnico,
    material,
    perfil,
    mecanismo,
    cedula,
    grano,
    polos,
    amperaje,
    calibreAwg,
    angulo,
    temperaturaLuz,
    acabadoColor,
    cantidadEmpaque,
    codigoFabricante,
    esRepuesto,
    headNoun,
    forTargetTokens,
  };
}