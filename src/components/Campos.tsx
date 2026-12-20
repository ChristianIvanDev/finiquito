import type { ReactNode } from 'react';

/** Número no negativo; vacío es cero. */
export const leerNumero = (v: string, entero = false) => {
  const n = Number(v.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return 0;
  return entero ? Math.floor(n) : n;
};

export function Campo({ etiqueta, ayuda, grupo, children }: { etiqueta: string; ayuda?: ReactNode; grupo?: boolean; children: ReactNode }) {
  // Un grupo de opciones no va dentro de <label>: su nombre lo da el propio grupo.
  const Envoltura = grupo ? 'div' : 'label';
  return (
    <Envoltura className="campo">
      <span className="campo__etiqueta" aria-hidden={grupo || undefined}>{etiqueta}</span>
      {children}
      {ayuda && <span className="campo__ayuda">{ayuda}</span>}
    </Envoltura>
  );
}

export function Numero({ valor, alCambiar, entero, max, paso }: { valor: number; alCambiar: (n: number) => void; entero?: boolean; max?: number; paso?: number }) {
  return (
    <input
      className="entrada entrada--num"
      type="number"
      inputMode={entero ? 'numeric' : 'decimal'}
      min={0}
      max={max}
      step={paso ?? (entero ? 1 : 'any')}
      value={Number.isFinite(valor) ? valor : 0}
      onChange={(e) => alCambiar(Math.min(max ?? Infinity, leerNumero(e.target.value, entero)))}
    />
  );
}

export function Fecha({ valor, alCambiar }: { valor: string; alCambiar: (v: string) => void }) {
  return <input className="entrada" type="date" min="1950-01-01" max="2100-12-31" value={valor} onChange={(e) => e.target.value && alCambiar(e.target.value)} />;
}

export function Opciones<T extends string>({ nombre, valor, opciones, alCambiar }: { nombre: string; valor: T; opciones: [T, string][]; alCambiar: (v: T) => void }) {
  return (
    <div className="segmentos" role="radiogroup" aria-label={nombre}>
      {opciones.map(([v, texto]) => (
        <label key={v} className={v === valor ? 'segmento segmento--activo' : 'segmento'}>
          <input type="radio" name={nombre} value={v} checked={v === valor} onChange={() => alCambiar(v)} />
          {texto}
        </label>
      ))}
    </div>
  );
}
