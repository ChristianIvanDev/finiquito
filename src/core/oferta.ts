import { centavos } from './dinero';
import { impuesto, NOMBRES, type Clave, type Datos, type Grupo, type Impuesto, type Pago, type Resultado } from './liquidacion';

/**
 * Compara lo que ofrece la empresa con lo que marca la ley. La oferta se escribe como un total o
 * concepto por concepto, como suele venir en el recibo de finiquito.
 */

export type ClaveOferta = Clave | 'gratificacion';
export const CLAVES_OFERTA: ClaveOferta[] = ['sueldo', 'aguinaldo', 'vacaciones', 'primaVacacional', 'primaAntiguedad', 'tresMeses', 'art50', 'gratificacion'];
export const NOMBRE_OFERTA: Record<ClaveOferta, string> = { ...NOMBRES, gratificacion: 'Gratificación u otro pago' };
const GRUPO: Record<ClaveOferta, Grupo> = {
  sueldo: 'finiquito',
  aguinaldo: 'finiquito',
  vacaciones: 'finiquito',
  primaVacacional: 'finiquito',
  primaAntiguedad: 'separacion',
  tresMeses: 'separacion',
  art50: 'separacion',
  gratificacion: 'separacion',
};

export interface Oferta {
  modo: 'total' | 'conceptos';
  total: number;
  conceptos: Partial<Record<ClaveOferta, number>>;
}

export interface Renglon {
  clave: ClaveOferta;
  nombre: string;
  ley: number;
  oferta: number;
  diferencia: number;
}

export type Veredicto = 'menosQueDevengado' | 'parcial' | 'completa' | 'sinOferta';

export interface Comparacion {
  total: number;
  renglones: Renglon[];
  /** Lo que falta para llegar a lo que marca la ley (0 si la cubre). */
  falta: number;
  /** Qué parte de la liquidación legal cubre, en porcentaje. */
  porcentaje: number;
  /** Qué parte de lo separable (primas e indemnizaciones) cubre después de pagar lo devengado. */
  porcentajeSeparacion: number;
  veredicto: Veredicto;
  /** Conceptos devengados que la oferta paga por debajo de la ley (en modo por conceptos). */
  devengadosIncompletos: Renglon[];
  impuesto: Impuesto;
}

export function comparar(oferta: Oferta, d: Datos, r: Resultado): Comparacion {
  const leyDe = (k: ClaveOferta) => r.conceptos.find((c) => c.clave === k)?.importe ?? 0;
  let pagos: Pago[];
  let renglones: Renglon[] = [];
  if (oferta.modo === 'conceptos') {
    pagos = CLAVES_OFERTA.map((k) => ({ clave: k, grupo: GRUPO[k], importe: centavos(Math.max(0, oferta.conceptos[k] ?? 0)) })).filter((p) => p.importe > 0);
    renglones = CLAVES_OFERTA.filter((k) => leyDe(k) > 0 || (oferta.conceptos[k] ?? 0) > 0).map((k) => {
      const of = centavos(Math.max(0, oferta.conceptos[k] ?? 0));
      return { clave: k, nombre: NOMBRE_OFERTA[k], ley: leyDe(k), oferta: of, diferencia: centavos(of - leyDe(k)) };
    });
  } else {
    // Un total: lo primero que paga es lo ya ganado y el resto cuenta como pago por separación.
    const t = centavos(Math.max(0, oferta.total));
    const parteDevengada = Math.min(t, r.devengado);
    pagos = [];
    let resto = parteDevengada;
    for (const c of r.conceptos.filter((x) => x.grupo === 'finiquito')) {
      const p = Math.min(resto, c.importe);
      if (p > 0) pagos.push({ clave: c.clave, grupo: 'finiquito', importe: centavos(p) });
      resto = centavos(resto - p);
    }
    if (t - parteDevengada > 0) pagos.push({ clave: 'gratificacion', grupo: 'separacion', importe: centavos(t - parteDevengada) });
  }
  const total = centavos(pagos.reduce((a, p) => a + p.importe, 0));
  const devengadosIncompletos = renglones.filter((x) => GRUPO[x.clave] === 'finiquito' && x.diferencia < 0);
  const veredicto: Veredicto =
    total <= 0 ? 'sinOferta' : total < r.devengado || devengadosIncompletos.length ? 'menosQueDevengado' : total < r.bruto ? 'parcial' : 'completa';
  const porcentaje = r.bruto > 0 ? (total / r.bruto) * 100 : 0;
  const porcentajeSeparacion = r.separacion > 0 ? (Math.max(0, total - r.devengado) / r.separacion) * 100 : total >= r.devengado ? 100 : 0;
  return {
    total,
    renglones,
    falta: centavos(Math.max(0, r.bruto - total)),
    porcentaje,
    porcentajeSeparacion,
    veredicto,
    devengadosIncompletos,
    impuesto: impuesto(pagos, d, r),
  };
}

/** Los pagos que marca la ley, para calcular su ISR igual que el de la oferta. */
export const pagosLey = (r: Resultado): Pago[] => r.conceptos.map((c) => ({ clave: c.clave, grupo: c.grupo, importe: c.importe }));
