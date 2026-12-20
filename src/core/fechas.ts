/**
 * Fechas sin hora ni zona horaria, como texto AAAA-MM-DD. Se cuentan días en UTC para que un
 * cambio de horario o la zona de quien usa la página nunca muevan un día.
 */
const DIA = 86_400_000;

export function aUtc(fecha: string): number {
  const [a, m, d] = fecha.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
}

export function esFecha(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [a, m, d] = texto.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

/** Días entre dos fechas contando ambas: del 1 al 31 de enero son 31. */
export function diasInclusivos(desde: string, hasta: string): number {
  return Math.round((aUtc(hasta) - aUtc(desde)) / DIA) + 1;
}

/** La misma fecha n años después; el 29 de febrero pasa al 28 si el año no es bisiesto. */
export function sumarAnios(fecha: string, n: number): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const f = new Date(Date.UTC(a + n, m - 1, d));
  if (f.getUTCMonth() !== m - 1) f.setUTCDate(0);
  return f.toISOString().slice(0, 10);
}

/** Años completos cumplidos entre dos fechas (como una edad). */
export function aniosCumplidos(desde: string, hasta: string): number {
  let n = Number(hasta.slice(0, 4)) - Number(desde.slice(0, 4));
  if (aUtc(sumarAnios(desde, n)) > aUtc(hasta)) n--;
  return Math.max(0, n);
}
