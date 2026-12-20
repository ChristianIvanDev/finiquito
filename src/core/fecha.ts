/**
 * Fechas de calendario sin hora ni zona horaria ("2026-09-16").
 *
 * Un plazo se cuenta por días del calendario, no por instantes: si se usara `Date` con hora local,
 * el 16 de septiembre podría convertirse en el 15 al cambiar de zona. Aquí todo se calcula en UTC
 * y se guarda como texto ISO.
 */

export type FechaISO = string;

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function crear(anio: number, mes: number, dia: number): FechaISO {
  return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

export function partes(f: FechaISO): { anio: number; mes: number; dia: number } {
  const m = ISO.exec(f);
  if (!m) throw new RangeError(`Fecha no válida: ${f}. Usa el formato AAAA-MM-DD.`);
  return { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
}

/** ¿Es una fecha real? (rechaza 2026-02-30 y similares). */
export function esValida(f: string): f is FechaISO {
  const m = ISO.exec(f);
  if (!m) return false;
  const { anio, mes, dia } = { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDelMes(anio, mes);
}

export const esBisiesto = (anio: number) => (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;

export function diasDelMes(anio: number, mes: number): number {
  return [31, esBisiesto(anio) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
}

/** Días desde el 1970-01-01: permite restar y sumar fechas sin errores de horario de verano. */
export function aDias(f: FechaISO): number {
  const { anio, mes, dia } = partes(f);
  return Date.UTC(anio, mes - 1, dia) / 86_400_000;
}

export function desdeDias(n: number): FechaISO {
  const d = new Date(n * 86_400_000);
  return crear(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export const sumarDias = (f: FechaISO, n: number): FechaISO => desdeDias(aDias(f) + n);

export const diferencia = (desde: FechaISO, hasta: FechaISO): number => aDias(hasta) - aDias(desde);

/** 0 = domingo, 1 = lunes … 6 = sábado (igual que `Date.getDay`). */
export function diaSemana(f: FechaISO): number {
  return (((aDias(f) + 4) % 7) + 7) % 7; // el 1970-01-01 fue jueves
}

/** El n-ésimo día de la semana de un mes: n-ésimo(2026, 2, 1, 1) = primer lunes de febrero. */
export function enesimo(anio: number, mes: number, semana: number, n: number): FechaISO {
  const primero = crear(anio, mes, 1);
  const desfase = (semana - diaSemana(primero) + 7) % 7;
  return sumarDias(primero, desfase + (n - 1) * 7);
}

export const NOMBRE_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const NOMBRE_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** «miércoles 16 de septiembre de 2026». */
export function largo(f: FechaISO): string {
  const { anio, mes, dia } = partes(f);
  return `${NOMBRE_DIA[diaSemana(f)]} ${dia} de ${NOMBRE_MES[mes - 1]} de ${anio}`;
}

/** «mar 17 nov»: para listas compactas. */
export function corto(f: FechaISO): string {
  const { mes, dia } = partes(f);
  return `${NOMBRE_DIA[diaSemana(f)].slice(0, 3)} ${dia} ${NOMBRE_MES[mes - 1].slice(0, 3)}`;
}
