/**
 * Prestaciones mínimas de la Ley Federal del Trabajo que entran en varios cálculos.
 */

/** Días de un mes promedio (365 / 12 ≈ 30.4), el que usan el SAT y el IMSS para pagos mensuales. */
export const DIAS_MES = 30.4;

/** Aguinaldo mínimo: 15 días de salario (LFT art. 87). */
export const AGUINALDO_MINIMO = 15;

/** Prima vacacional mínima: 25 % del salario de los días de vacaciones (LFT art. 80). */
export const PRIMA_VACACIONAL_MINIMA = 25;

/**
 * Días de vacaciones según los años cumplidos (LFT art. 76, reforma vigente desde 2023):
 * 12 el primer año y 2 más por año hasta 20 en el quinto; a partir del sexto, 2 más cada 5 años.
 */
export function diasVacaciones(aniosCumplidos: number): number {
  const anio = Math.max(1, Math.floor(aniosCumplidos) + 1); // el año que se está cursando
  if (anio <= 5) return 10 + 2 * anio;
  return 20 + 2 * Math.ceil((anio - 5) / 5);
}

/**
 * Factor de integración del salario base de cotización: el salario diario más la parte diaria
 * del aguinaldo y de la prima vacacional (Ley del Seguro Social art. 27).
 */
export function factorIntegracion(diasAguinaldo: number, diasVac: number, primaVacacional: number): number {
  return 1 + (diasAguinaldo + diasVac * (primaVacacional / 100)) / 365;
}
