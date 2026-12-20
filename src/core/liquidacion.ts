import { centavos } from './dinero';
import { aniosCumplidos, aUtc, diasInclusivos, sumarAnios } from './fechas';
import { isrTarifa, retencionMensual } from './isr';
import { diasVacaciones, factorIntegracion } from './prestaciones';
import { TABLAS, type Tablas } from './tablas';

/**
 * Lo que marca la Ley Federal del Trabajo al terminar la relación. El cálculo sale de Quincena
 * (del mismo autor), con dos cambios: el salario diario es el mensual entre 30 (LFT art. 89) y
 * los contratos por tiempo determinado tienen su propia indemnización (art. 50, fr. I).
 */

export type Motivo = 'renuncia' | 'despido';
export type Contrato = 'indeterminado' | 'determinado';
export type Zona = 'general' | 'frontera';

export interface Datos {
  sueldoMensual: number;
  ingreso: string;
  salida: string;
  motivo: Motivo;
  contrato: Contrato;
  zona: Zona;
  diasAguinaldo: number;
  primaVacacional: number;
  diasPendientes: number;
  vacacionesTomadas: number;
  vacacionesAnteriores: number;
  /** La empresa no quiere reinstalarte y la ley se lo permite (art. 49): suma la indemnización del art. 50, fr. I o II. */
  sinReinstalacion: boolean;
}

export type Grupo = 'finiquito' | 'separacion';
export type Clave = 'sueldo' | 'aguinaldo' | 'vacaciones' | 'primaVacacional' | 'primaAntiguedad' | 'tresMeses' | 'art50';

export interface Concepto {
  clave: Clave;
  nombre: string;
  grupo: Grupo;
  cuenta: string;
  importe: number;
  fundamento: string;
}

export interface Resultado {
  diario: number;
  integrado: number;
  antiguedad: { dias: number; anios: number; cumplidos: number; diasExtra: number };
  conceptos: Concepto[];
  /** Lo ya ganado: sueldo, aguinaldo, vacaciones y su prima. Se debe aunque renuncies y no se puede renunciar a ello (art. 33). */
  devengado: number;
  /** Lo que se paga por la separación: primas e indemnizaciones. */
  separacion: number;
  bruto: number;
}

export const DIAS_MES_LFT = 30;
export const NOMBRES: Record<Clave, string> = {
  sueldo: 'Sueldo pendiente',
  aguinaldo: 'Aguinaldo proporcional',
  vacaciones: 'Vacaciones no disfrutadas',
  primaVacacional: 'Prima vacacional',
  primaAntiguedad: 'Prima de antigüedad',
  tresMeses: 'Indemnización de 3 meses',
  art50: 'Indemnización del art. 50',
};

const n2 = (x: number) => x.toLocaleString('es-MX', { maximumFractionDigits: 2 });
const $ = (x: number) => `$${x.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function calcular(d: Datos, tablas: Tablas = TABLAS): Resultado {
  const minimo = tablas.salarioMinimo[d.zona];
  const diario = centavos(d.sueldoMensual / DIAS_MES_LFT);
  const dias = diasInclusivos(d.ingreso, d.salida);
  const cumplidos = aniosCumplidos(d.ingreso, d.salida);
  const anios = dias / 365;
  const vacAnio = diasVacaciones(cumplidos);
  // La base de una indemnización no puede ser menor al salario mínimo (art. 485).
  const integrado = centavos(Math.max(minimo, diario * factorIntegracion(d.diasAguinaldo, vacAnio, d.primaVacacional)));
  const c: Concepto[] = [];
  const poner = (clave: Clave, grupo: Grupo, cuenta: string, importe: number, fundamento: string) =>
    c.push({ clave, nombre: NOMBRES[clave], grupo, cuenta, importe: centavos(importe), fundamento });

  if (d.diasPendientes > 0) poner('sueldo', 'finiquito', `${n2(d.diasPendientes)} días × ${$(diario)}`, d.diasPendientes * diario, 'LFT arts. 82 y 89');

  const inicioAnio = `${d.salida.slice(0, 4)}-01-01`;
  const desde = aUtc(d.ingreso) > aUtc(inicioAnio) ? d.ingreso : inicioAnio;
  const diasAnio = diasInclusivos(desde, d.salida);
  poner('aguinaldo', 'finiquito', `${d.diasAguinaldo} días × ${diasAnio}/365 × ${$(diario)}`, (diario * d.diasAguinaldo * diasAnio) / 365, 'LFT art. 87');

  const aniversario = sumarAnios(d.ingreso, cumplidos);
  const diasExtra = diasInclusivos(aniversario, d.salida);
  const vacDias = Math.max(0, (vacAnio * diasExtra) / 365 - d.vacacionesTomadas) + d.vacacionesAnteriores;
  if (vacDias > 0) {
    const vac = centavos(vacDias * diario);
    poner('vacaciones', 'finiquito', `${n2(vacDias)} días × ${$(diario)} (${vacAnio} al año, ${diasExtra} días desde el último aniversario)`, vac, 'LFT arts. 76 y 79');
    poner('primaVacacional', 'finiquito', `${$(vac)} × ${d.primaVacacional} %`, vac * (d.primaVacacional / 100), 'LFT art. 80');
  }

  // Prima de antigüedad: 12 días por año, con el salario topado en dos mínimos (arts. 162, 485 y 486).
  // Si renuncias, solo a partir de 15 años.
  if (d.motivo === 'despido' || anios >= 15) {
    const topado = Math.min(integrado, 2 * minimo);
    poner('primaAntiguedad', 'separacion', `12 días × ${n2(anios)} años × ${$(topado)}${topado < integrado ? ' (tope de 2 salarios mínimos)' : ''}`, 12 * anios * topado, 'LFT arts. 162, 485 y 486');
  }

  if (d.motivo === 'despido') {
    poner('tresMeses', 'separacion', `90 días × ${$(integrado)} de salario integrado`, 90 * integrado, 'LFT arts. 48, 50 fr. III y 89');
    if (d.sinReinstalacion) {
      if (d.contrato === 'indeterminado') {
        poner('art50', 'separacion', `20 días × ${n2(anios)} años × ${$(integrado)}`, 20 * anios * integrado, 'LFT arts. 49 y 50, fr. II');
      } else if (anios < 1) {
        poner('art50', 'separacion', `la mitad de ${dias} días de servicio × ${$(integrado)}`, (dias / 2) * integrado, 'LFT arts. 49 y 50, fr. I');
      } else {
        poner('art50', 'separacion', `6 meses por el primer año + 20 días × ${n2(anios - 1)} años siguientes × ${$(integrado)}`, (6 * DIAS_MES_LFT + 20 * (anios - 1)) * integrado, 'LFT arts. 49 y 50, fr. I');
      }
    }
  }

  const suma = (g: Grupo) => centavos(c.filter((x) => x.grupo === g).reduce((a, x) => a + x.importe, 0));
  const devengado = suma('finiquito');
  const separacion = suma('separacion');
  return { diario, integrado, antiguedad: { dias, anios, cumplidos, diasExtra }, conceptos: c, devengado, separacion, bruto: centavos(devengado + separacion) };
}

export interface Pago {
  grupo: Grupo;
  clave: Clave | 'gratificacion';
  importe: number;
}

export interface Impuesto {
  exento: number;
  gravado: number;
  isr: number;
  neto: number;
  /** Tasa del último sueldo mensual (LISR art. 96), si se usó para la separación. */
  tasaSeparacion: number | null;
}

/**
 * ISR estimado de un conjunto de pagos (LISR arts. 93 y 96), igual que en Quincena:
 * - aguinaldo exento hasta 30 UMA y prima vacacional hasta 15 UMA;
 * - lo de separación exento hasta 90 UMA por año de servicio (más de seis meses cuentan como año);
 * - si lo gravado por separación es menor que el último sueldo mensual, se suma al mes; si no, paga
 *   con la tasa del ISR del último sueldo.
 */
export function impuesto(pagos: Pago[], d: Datos, r: Resultado, tablas: Tablas = TABLAS): Impuesto {
  let exento = 0;
  let gravadoMes = 0;
  let separacion = 0;
  for (const p of pagos) {
    if (p.grupo === 'separacion') {
      separacion += p.importe;
      continue;
    }
    const tope = p.clave === 'aguinaldo' ? 30 * tablas.uma : p.clave === 'primaVacacional' ? 15 * tablas.uma : 0;
    const ex = Math.min(p.importe, tope);
    exento += ex;
    gravadoMes += p.importe - ex;
  }
  const aniosExencion = r.antiguedad.cumplidos + (r.antiguedad.diasExtra > 182 ? 1 : 0);
  const exSep = Math.min(separacion, 90 * tablas.uma * aniosExencion);
  exento += exSep;
  const gravadoSep = centavos(separacion - exSep);
  let tasa: number | null = null;
  let isrSep = 0;
  if (gravadoSep > 0 && gravadoSep < d.sueldoMensual) gravadoMes += gravadoSep;
  else if (gravadoSep > 0) {
    tasa = isrTarifa(d.sueldoMensual, tablas.tarifaMensual).isr / d.sueldoMensual;
    isrSep = gravadoSep * tasa;
  }
  const isr = centavos(retencionMensual(centavos(gravadoMes), tablas).retencion + isrSep);
  const total = centavos(pagos.reduce((a, p) => a + p.importe, 0));
  return { exento: centavos(exento), gravado: centavos(gravadoMes + gravadoSep), isr, neto: centavos(total - isr), tasaSeparacion: tasa };
}
