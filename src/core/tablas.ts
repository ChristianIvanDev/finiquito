/**
 * Valores que cambian cada año, cada uno con la publicación de donde sale. Para actualizar a otro
 * año basta con agregar sus valores aquí y revisar que las pruebas sigan pasando.
 */

export interface Renglon {
  limiteInferior: number;
  cuotaFija: number;
  /** Por ciento que se aplica sobre el excedente del límite inferior. */
  porcentaje: number;
}

export interface Tablas {
  anio: number;
  /** Unidad de Medida y Actualización, valor diario. */
  uma: number;
  umaMensual: number;
  salarioMinimo: { general: number; frontera: number };
  /** Tarifa mensual del ISR (LISR art. 96). */
  tarifaMensual: Renglon[];
  subsidio: {
    /** Monto mensual máximo del subsidio para el empleo. */
    mensual: number;
    /** Solo lo reciben ingresos mensuales gravables de hasta esta cantidad. */
    limiteIngreso: number;
  };
  fuentes: { concepto: string; fuente: string }[];
}

const r = (limiteInferior: number, cuotaFija: number, porcentaje: number): Renglon => ({ limiteInferior, cuotaFija, porcentaje });

export const TABLAS_2026: Tablas = {
  anio: 2026,
  uma: 117.31,
  umaMensual: 3566.22,
  salarioMinimo: { general: 315.04, frontera: 440.87 },
  tarifaMensual: [
    r(0.01, 0, 1.92),
    r(844.6, 16.22, 6.4),
    r(7168.52, 420.95, 10.88),
    r(12598.03, 1011.68, 16),
    r(14644.65, 1339.14, 17.92),
    r(17533.65, 1856.84, 21.36),
    r(35362.84, 5665.16, 23.52),
    r(55736.69, 10457.09, 30),
    r(106410.51, 25659.23, 32),
    r(141880.67, 37009.69, 34),
    r(425642, 133488.54, 35),
  ],
  subsidio: { mensual: 535.65, limiteIngreso: 11492.66 },
  fuentes: [
    {
      concepto: 'Tarifa mensual del ISR',
      fuente: 'Anexo 8 de la Resolución Miscelánea Fiscal para 2026, apartado B, fracción V (DOF 28/12/2025)',
    },
    {
      concepto: 'Subsidio para el empleo: 15.02 % de la UMA mensual, para ingresos de hasta $11,492.66',
      fuente: 'Decreto que modifica el diverso por el que se otorga el subsidio para el empleo (DOF 31/12/2025)',
    },
    { concepto: 'UMA de $117.31 diarios y $3,566.22 mensuales', fuente: 'INEGI, vigente del 1 de febrero de 2026 al 31 de enero de 2027 (DOF 09/01/2026)' },
    {
      concepto: 'Salario mínimo de $315.04 diarios ($440.87 en la Zona Libre de la Frontera Norte)',
      fuente: 'Comisión Nacional de los Salarios Mínimos, vigente desde el 1 de enero de 2026',
    },
  ],
};

export const TABLAS = TABLAS_2026;
