/**
 * Utilidades de normalización de texto (tildes, mayúsculas, signos).
 * Referenciado explícitamente en KitSana_Neon.sql (situacion_sintoma):
 * la normalización la realiza la capa de servicio para conservar exactamente
 * el comportamiento de coincidencia de síntomas del Taller 2.
 */

export function removeAccents(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizeText(input: string): string {
  return removeAccents(input)
    .toLowerCase()
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(input: string): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];
  return normalized.split(' ').filter((token) => token.length >= 2);
}

/**
 * Convierte valores de arreglos custom enum de PostgreSQL (p. ej. "{adulto,nino,bebe}")
 * a string[] de TypeScript de manera segura.
 */
export function parsePgArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '{}' || trimmed === '') return [];
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      return trimmed
        .slice(1, -1)
        .split(',')
        .map((item) => item.replace(/^"|"$/g, '').trim())
        .filter(Boolean);
    }
  }
  return [];
}
