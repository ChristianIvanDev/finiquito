/** Redondea a centavos sin los errores del punto flotante (1.005 → 1.01, no 1.00). */
export function centavos(monto: number): number {
  return Math.round((monto + Number.EPSILON) * 100) / 100;
}

const PESOS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });

/** $1,234.56 */
export function pesos(monto: number): string {
  return PESOS.format(centavos(monto));
}

/** Interpreta lo que escribe una persona: «1,234.50», «$ 1234.5», «1234». Devuelve null si no es un número. */
export function leerMonto(texto: string): number | null {
  const limpio = texto.replace(/[\s$,]/g, '');
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  return Number(limpio);
}
