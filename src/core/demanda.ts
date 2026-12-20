import { centavos } from './dinero';
import { DIAS_MES_LFT, type Resultado } from './liquidacion';

/**
 * Lo que podrías reclamar si demandas por despido injustificado y el patrón no prueba la causa
 * (LFT art. 48): la liquidación, más los salarios vencidos desde el despido hasta por 12 meses y,
 * si el juicio sigue después, 2 % mensual sobre 15 meses de salario.
 */

export interface DatosDemanda {
  /** Meses que tardaría en pagarse, desde el despido. */
  meses: number;
  /** Lo que cobraría quien te represente, en porcentaje de lo que recibas. La Procuraduría de la Defensa del Trabajo no cobra. */
  honorarios: number;
}

export interface Demanda {
  liquidacion: number;
  salariosVencidos: number;
  mesesVencidos: number;
  intereses: number;
  mesesInteres: number;
  bruto: number;
  honorarios: number;
  /** Lo que te quedaría antes de impuestos. */
  despuesDeHonorarios: number;
  cuentas: { salarios: string; intereses: string };
}

export const MAX_MESES = 60;

const $ = (x: number) => `$${x.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const m1 = (x: number) => x.toLocaleString('es-MX', { maximumFractionDigits: 1 });

export function demandar(r: Resultado, d: DatosDemanda): Demanda {
  const meses = Math.min(MAX_MESES, Math.max(0, d.meses));
  const mesesVencidos = Math.min(12, meses);
  const salariosVencidos = centavos(mesesVencidos * DIAS_MES_LFT * r.integrado);
  const mesesInteres = Math.max(0, meses - 12);
  // Interés simple: el texto dice «capitalizable al momento del pago», es decir, se suma al pagar.
  const base15 = centavos(15 * DIAS_MES_LFT * r.integrado);
  const intereses = centavos(base15 * 0.02 * mesesInteres);
  const bruto = centavos(r.bruto + salariosVencidos + intereses);
  const pct = Math.min(100, Math.max(0, d.honorarios));
  const honorarios = centavos((bruto * pct) / 100);
  return {
    liquidacion: r.bruto,
    salariosVencidos,
    mesesVencidos,
    intereses,
    mesesInteres,
    bruto,
    honorarios,
    despuesDeHonorarios: centavos(bruto - honorarios),
    cuentas: {
      salarios: `${m1(mesesVencidos)} meses × 30 días × ${$(r.integrado)}`,
      intereses: mesesInteres > 0 ? `2 % × ${m1(mesesInteres)} meses × ${$(base15)} (15 meses de salario)` : 'no hay: se paga antes de 12 meses',
    },
  };
}
