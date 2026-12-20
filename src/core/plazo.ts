import { crear, diaSemana, diasDelMes, enesimo, partes, sumarDias, type FechaISO } from './fecha';

/**
 * Plazo para reclamar un despido (LFT art. 518): dos meses desde el día siguiente a la separación.
 * Se detiene al presentar la solicitud de conciliación (arts. 518 y 521, fr. III). Los meses se
 * cuentan por los días que tienen y, si el último día es feriado, vence el primer día útil
 * siguiente (art. 522).
 */

export interface Plazo {
  desde: FechaISO;
  /** El último día de los dos meses. */
  vence: FechaISO;
  /** Si `vence` es inhábil, el siguiente día hábil; si no, el mismo. */
  habil: FechaISO;
  motivo: string | null;
}

/** Días de descanso obligatorio del art. 74 (sin los de elecciones, que cambian cada vez). */
export function descansos(anio: number): Map<FechaISO, string> {
  const m = new Map<FechaISO, string>([
    [crear(anio, 1, 1), '1 de enero'],
    [enesimo(anio, 2, 1, 1), 'primer lunes de febrero'],
    [enesimo(anio, 3, 1, 3), 'tercer lunes de marzo'],
    [crear(anio, 5, 1), '1 de mayo'],
    [crear(anio, 9, 16), '16 de septiembre'],
    [enesimo(anio, 11, 1, 3), 'tercer lunes de noviembre'],
    [crear(anio, 12, 25), '25 de diciembre'],
  ]);
  if (anio >= 2024 && (anio - 2024) % 6 === 0) m.set(crear(anio, 10, 1), 'transmisión del Poder Ejecutivo');
  return m;
}

export function porQueInhabil(f: FechaISO): string | null {
  const d = diaSemana(f);
  if (d === 0) return 'domingo';
  if (d === 6) return 'sábado';
  return descansos(partes(f).anio).get(f) ?? null;
}

/** La misma fecha n meses después; si el día no existe, el último del mes. */
export function sumarMeses(f: FechaISO, n: number): FechaISO {
  const p = partes(f);
  const total = p.mes - 1 + n;
  const anio = p.anio + Math.floor(total / 12);
  const mes = (total % 12) + 1;
  return crear(anio, mes, Math.min(p.dia, diasDelMes(anio, mes)));
}

export function plazoDespido(salida: FechaISO): Plazo {
  const desde = sumarDias(salida, 1);
  const vence = sumarMeses(salida, 2);
  let habil = vence;
  for (let i = 0; i < 30 && porQueInhabil(habil); i++) habil = sumarDias(habil, 1);
  return { desde, vence, habil, motivo: porQueInhabil(vence) };
}
