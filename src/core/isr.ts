import { centavos } from './dinero';
import { TABLAS, type Renglon, type Tablas } from './tablas';

export interface CalculoIsr {
  base: number;
  renglon: Renglon;
  excedente: number;
  impuestoMarginal: number;
  /** ISR según la tarifa, antes del subsidio. */
  isr: number;
}

/**
 * ISR de la tarifa del artículo 96: se busca el renglón donde cae la base, al excedente sobre su
 * límite inferior se le aplica su porcentaje y se suma la cuota fija.
 */
export function isrTarifa(base: number, tarifa: Renglon[] = TABLAS.tarifaMensual): CalculoIsr {
  const renglon = [...tarifa].reverse().find((x) => base >= x.limiteInferior) ?? tarifa[0];
  if (base <= 0) return { base, renglon, excedente: 0, impuestoMarginal: 0, isr: 0 };
  const excedente = centavos(base - renglon.limiteInferior);
  const impuestoMarginal = centavos(excedente * (renglon.porcentaje / 100));
  return { base, renglon, excedente, impuestoMarginal, isr: centavos(impuestoMarginal + renglon.cuotaFija) };
}

/** Subsidio para el empleo del mes: solo para ingresos gravables de hasta el límite del decreto. */
export function subsidioEmpleo(ingresoMensual: number, tablas: Tablas = TABLAS): number {
  return ingresoMensual > 0 && ingresoMensual <= tablas.subsidio.limiteIngreso ? tablas.subsidio.mensual : 0;
}

export interface RetencionMensual extends CalculoIsr {
  subsidio: number;
  /** Lo que se retiene: el ISR menos el subsidio, nunca negativo. */
  retencion: number;
  /** Parte del subsidio que no se usa porque el ISR es menor: ya no se entrega en efectivo. */
  subsidioSinUsar: number;
}

/**
 * Retención mensual de un sueldo. Desde 2024 el subsidio solo reduce el ISR: si es mayor, la
 * diferencia no se paga al trabajador.
 */
export function retencionMensual(ingresoGravable: number, tablas: Tablas = TABLAS): RetencionMensual {
  const calculo = isrTarifa(ingresoGravable, tablas.tarifaMensual);
  const subsidio = subsidioEmpleo(ingresoGravable, tablas);
  const retencion = centavos(Math.max(0, calculo.isr - subsidio));
  return { ...calculo, subsidio, retencion, subsidioSinUsar: centavos(Math.max(0, subsidio - calculo.isr)) };
}
