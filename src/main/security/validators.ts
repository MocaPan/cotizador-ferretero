const MAX_QUERY_LENGTH = 120;

/**
 * Dominios oficiales permitidos para apertura externa.
 * Se completarán y verificarán contra los sitios reales en la Fase 1.
 */
const ALLOWED_EXTERNAL_DOMAINS: readonly string[] = [
  'epaenlinea.com',
  'ellagar.com',
  'construplaza.com',
];

export function sanitizeText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, '') // Elimina etiquetas HTML residuales
    .replace(/[\u0000-\u001F\u007F]/g, '') // Elimina caracteres de control
    .trim();
}

export function validateSearchQuery(rawQuery: unknown): string {
  const cleaned = sanitizeText(rawQuery);
  if (!cleaned) {
    throw new Error('El término de búsqueda no puede estar vacío.');
  }
  return cleaned.slice(0, MAX_QUERY_LENGTH);
}

export function isAllowedExternalUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== 'string') return false;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;

    const hostname = parsed.hostname.toLowerCase();
    return ALLOWED_EXTERNAL_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}