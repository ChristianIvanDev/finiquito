import type { DatosDemanda } from './demanda';
import type { Datos } from './liquidacion';
import type { Oferta } from './oferta';

/** Un despido después de casi ocho años, con una oferta redonda de la empresa. Los datos son inventados. */
export const DATOS: Datos = {
  sueldoMensual: 18000,
  ingreso: '2019-03-04',
  salida: '2026-12-15',
  motivo: 'despido',
  contrato: 'indeterminado',
  zona: 'general',
  diasAguinaldo: 15,
  primaVacacional: 25,
  diasPendientes: 15,
  vacacionesTomadas: 6,
  vacacionesAnteriores: 0,
  sinReinstalacion: false,
};

export const OFERTA: Oferta = { modo: 'total', total: 60000, conceptos: {} };

export const DEMANDA: DatosDemanda = { meses: 18, honorarios: 0 };
