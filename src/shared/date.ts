/**
 * Utilidades de calendario en zona horaria de Colombia (America/Bogota),
 * alineadas con la función SQL dia_bogota(timestamptz).
 */

export function getBogotaDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date); // YYYY-MM-DD
}

export function getBogotaYesterdayString(date: Date = new Date()): string {
  const yesterday = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  return getBogotaDateString(yesterday);
}
