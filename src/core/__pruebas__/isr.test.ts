import { describe, expect, it } from 'vitest';
import { isrTarifa, retencionMensual, subsidioEmpleo } from '../isr';
import { TABLAS_2026 } from '../tablas';

describe('tarifa mensual 2026', () => {
  it('los límites crecen y cada cuota fija cuadra con el renglón anterior', () => {
    const t = TABLAS_2026.tarifaMensual;
    for (let i = 1; i < t.length; i++) {
      expect(t[i].limiteInferior).toBeGreaterThan(t[i - 1].limiteInferior);
      // La cuota fija de un renglón es el ISR del límite superior del anterior (al centavo, con tolerancia de redondeo).
      const isrAnterior = t[i - 1].cuotaFija + (t[i].limiteInferior - 0.01 - t[i - 1].limiteInferior) * (t[i - 1].porcentaje / 100);
      expect(Math.abs(isrAnterior - t[i].cuotaFija)).toBeLessThan(0.05);
    }
  });
});

describe('isrTarifa', () => {
  it('calcula con el renglón que corresponde', () => {
    // 10,000: renglón de 7,168.52 al 10.88 % con cuota de 420.95.
    const r = isrTarifa(10000);
    expect(r.renglon.limiteInferior).toBe(7168.52);
    expect(r.excedente).toBe(2831.48);
    expect(r.isr).toBe(729.02);
  });

  it('en el límite exacto usa ese renglón', () => {
    expect(isrTarifa(17533.65).isr).toBe(1856.84);
  });

  it('ingresos altos llegan al 35 %', () => {
    const r = isrTarifa(500000);
    expect(r.renglon.porcentaje).toBe(35);
    expect(r.isr).toBe(159513.84);
  });

  it('sin ingreso no hay impuesto', () => {
    expect(isrTarifa(0).isr).toBe(0);
  });
});

describe('subsidio para el empleo', () => {
  it('se aplica hasta el límite de ingreso del decreto', () => {
    expect(subsidioEmpleo(11492.66)).toBe(535.65);
    expect(subsidioEmpleo(11492.67)).toBe(0);
  });
});

describe('retencionMensual', () => {
  it('resta el subsidio al ISR', () => {
    const r = retencionMensual(10000);
    expect(r.subsidio).toBe(535.65);
    expect(r.retencion).toBe(193.37);
  });

  it('si el subsidio es mayor que el ISR, no se retiene nada y el resto no se paga', () => {
    // 3,000: ISR de 154.17, menor que el subsidio de 535.65.
    const r = retencionMensual(3000);
    expect(r.isr).toBe(154.17);
    expect(r.retencion).toBe(0);
    expect(r.subsidioSinUsar).toBe(381.48);
  });

  it('arriba del límite no hay subsidio', () => {
    const r = retencionMensual(20000);
    expect(r.subsidio).toBe(0);
    expect(r.retencion).toBe(2383.65);
  });
});
