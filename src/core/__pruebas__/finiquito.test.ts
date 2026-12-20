import { describe, expect, test } from 'vitest';
import { demandar } from '../demanda';
import { DATOS, DEMANDA, OFERTA } from '../ejemplo';
import { calcular, type Datos } from '../liquidacion';
import { comparar } from '../oferta';
import { plazoDespido, porQueInhabil, sumarMeses } from '../plazo';

const r = calcular(DATOS);
const imp = (clave: string, res = r) => res.conceptos.find((c) => c.clave === clave)?.importe ?? 0;

describe('lo que marca la ley', () => {
  test('salario diario entre 30 (art. 89) e integrado', () => {
    expect(r.diario).toBe(600);
    // 1 + (15 de aguinaldo + 22 de vacaciones × 25 %) / 365
    expect(r.integrado).toBe(633.7);
    expect(r.antiguedad).toMatchObject({ dias: 2844, cumplidos: 7, diasExtra: 287 });
  });
  test('lo devengado', () => {
    expect(imp('sueldo')).toBe(9000);
    expect(imp('aguinaldo')).toBe(8605.48); // 15 × 349/365 × 600
    expect(imp('vacaciones')).toBe(6779.18); // (22 × 287/365 − 6) × 600
    expect(imp('primaVacacional')).toBeCloseTo(1694.8, 1);
    expect(r.devengado).toBeCloseTo(26079.46, 1);
  });
  test('prima de antigüedad con tope de dos mínimos y 3 meses', () => {
    expect(imp('primaAntiguedad')).toBeCloseTo(12 * (2844 / 365) * 630.08, 1);
    expect(imp('tresMeses')).toBe(57033);
    expect(imp('art50')).toBe(0);
  });
  test('si renuncias antes de 15 años no hay prima de antigüedad ni indemnización', () => {
    const x = calcular({ ...DATOS, motivo: 'renuncia' });
    expect(x.separacion).toBe(0);
    expect(x.devengado).toBe(r.devengado);
  });
  test('art. 50: 20 días por año, o la regla de contrato por tiempo determinado', () => {
    expect(imp('art50', calcular({ ...DATOS, sinReinstalacion: true }))).toBeCloseTo(20 * (2844 / 365) * 633.7, 1);
    const det: Datos = { ...DATOS, contrato: 'determinado', sinReinstalacion: true };
    expect(imp('art50', calcular(det))).toBeCloseTo((180 + 20 * (2844 / 365 - 1)) * 633.7, 1);
    const corto = calcular({ ...det, ingreso: '2026-07-01' });
    expect(imp('art50', corto)).toBeCloseTo((corto.antiguedad.dias / 2) * corto.integrado, 1);
  });
  test('la base de la indemnización no baja del salario mínimo (art. 485)', () => {
    const x = calcular({ ...DATOS, sueldoMensual: 6000 });
    expect(x.integrado).toBe(315.04);
  });
});

describe('la oferta', () => {
  test('un total redondo: cubre lo devengado y una parte de la indemnización', () => {
    const c = comparar(OFERTA, DATOS, r);
    expect(c.veredicto).toBe('parcial');
    expect(c.falta).toBeCloseTo(r.bruto - 60000, 2);
    expect(c.porcentaje).toBeCloseTo((60000 / r.bruto) * 100, 5);
    expect(c.porcentajeSeparacion).toBeCloseTo(((60000 - r.devengado) / r.separacion) * 100, 5);
  });
  test('menos que lo ya ganado', () => {
    expect(comparar({ ...OFERTA, total: 20000 }, DATOS, r).veredicto).toBe('menosQueDevengado');
  });
  test('por conceptos: un concepto devengado incompleto se señala aunque el total alcance', () => {
    const c = comparar({ modo: 'conceptos', total: 0, conceptos: { sueldo: 9000, aguinaldo: 8605.48, vacaciones: 0, gratificacion: 200000 } }, DATOS, r);
    expect(c.veredicto).toBe('menosQueDevengado');
    expect(c.devengadosIncompletos.map((x) => x.clave)).toEqual(['vacaciones', 'primaVacacional']);
  });
  test('la oferta completa', () => {
    expect(comparar({ ...OFERTA, total: r.bruto }, DATOS, r).veredicto).toBe('completa');
  });
  test('el ISR de la oferta: lo de separación queda exento hasta 90 UMA por año', () => {
    const c = comparar(OFERTA, DATOS, r);
    // 8 años para la exención (7 cumplidos y más de seis meses): 90 × 117.31 × 8 = 84,463.20, más que la parte de separación
    expect(c.impuesto.tasaSeparacion).toBeNull();
    expect(c.impuesto.isr).toBeGreaterThan(0);
    expect(c.impuesto.neto).toBeLessThan(60000);
  });
});

describe('si demandas (art. 48)', () => {
  test('12 meses de salarios vencidos y 2 % mensual sobre 15 meses después', () => {
    const d = demandar(r, DEMANDA);
    expect(d.salariosVencidos).toBeCloseTo(12 * 30 * 633.7, 2);
    expect(d.intereses).toBeCloseTo(15 * 30 * 633.7 * 0.02 * 6, 2);
    expect(d.bruto).toBeCloseTo(r.bruto + d.salariosVencidos + d.intereses, 2);
  });
  test('si se resuelve antes de 12 meses no hay intereses', () => {
    const d = demandar(r, { meses: 7, honorarios: 30 });
    expect(d.salariosVencidos).toBeCloseTo(7 * 30 * 633.7, 2);
    expect(d.intereses).toBe(0);
    expect(d.despuesDeHonorarios).toBeCloseTo(d.bruto * 0.7, 2);
  });
});

describe('plazo para reclamar (art. 518)', () => {
  test('dos meses desde el día siguiente', () => {
    expect(plazoDespido('2026-12-15')).toMatchObject({ desde: '2026-12-16', vence: '2027-02-15', habil: '2027-02-15', motivo: null });
  });
  test('si vence en día inhábil, se recorre', () => {
    // 2027-03-15 es el tercer lunes de marzo
    expect(plazoDespido('2027-01-15')).toMatchObject({ vence: '2027-03-15', motivo: 'tercer lunes de marzo', habil: '2027-03-16' });
    expect(plazoDespido('2026-12-31').vence).toBe('2027-02-28');
    expect(porQueInhabil('2027-02-28')).toBe('domingo');
    expect(plazoDespido('2026-12-31').habil).toBe('2027-03-01');
  });
  test('meses que cruzan el año y días que no existen', () => {
    expect(sumarMeses('2027-11-30', 3)).toBe('2028-02-29');
    expect(porQueInhabil('2030-10-01')).toBe('transmisión del Poder Ejecutivo');
    expect(porQueInhabil('2026-10-01')).toBeNull();
  });
});
