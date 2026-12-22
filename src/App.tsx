import { useMemo, useState } from 'react';
import { demandar, MAX_MESES, type DatosDemanda } from './core/demanda';
import { DATOS, DEMANDA, OFERTA } from './core/ejemplo';
import { largo } from './core/fecha';
import { aUtc, esFecha } from './core/fechas';
import { calcular, impuesto, type Datos } from './core/liquidacion';
import { CLAVES_OFERTA, comparar, NOMBRE_OFERTA, pagosLey, type ClaveOferta, type Oferta } from './core/oferta';
import { plazoDespido } from './core/plazo';
import { TABLAS } from './core/tablas';
import { pesos } from './formato';
import { Campo, Fecha, Numero, Opciones } from './components/Campos';
import { Aviso, abrirDescargo } from './components/Aviso';

const MAX_SUELDO = 2_000_000;
const MAX_MONTO = 100_000_000;
const pct = (x: number) => `${Math.round(x).toLocaleString('es-MX')} %`;

export function App() {
  const [d, setD] = useState<Datos>(DATOS);
  const [o, setO] = useState<Oferta>(OFERTA);
  const [j, setJ] = useState<DatosDemanda>(DEMANDA);
  const poner = <K extends keyof Datos>(k: K, v: Datos[K]) => setD((x) => ({ ...x, [k]: v }));

  const error = !esFecha(d.ingreso) || !esFecha(d.salida) ? 'Revisa las fechas.' : aUtc(d.salida) < aUtc(d.ingreso) ? 'La salida es antes del ingreso.' : d.sueldoMensual <= 0 ? 'Escribe tu sueldo mensual.' : '';
  const r = useMemo(() => (error ? null : calcular(d)), [d, error]);
  const c = useMemo(() => (r ? comparar(o, d, r) : null), [o, d, r]);
  const dem = useMemo(() => (r && d.motivo === 'despido' ? demandar(r, j) : null), [r, j, d.motivo]);
  const isrLey = useMemo(() => (r ? impuesto(pagosLey(r), d, r) : null), [r, d]);
  const plazo = d.motivo === 'despido' && esFecha(d.salida) ? plazoDespido(d.salida) : null;

  return (
    <div className="app">
      <header className="cabecera no-imprimir">
        <a className="marca" href="./">
          <img className="marca__logo" src="favicon.svg" alt="" width="34" height="34" />
          <span>Finiquito</span>
        </a>
        <div className="cabecera__acciones">
          <button type="button" className="boton boton--quieto" onClick={() => { setD(DATOS); setO(OFERTA); setJ(DEMANDA); }}>Ejemplo</button>
          <button type="button" className="boton boton--quieto" onClick={() => window.print()}>Imprimir</button>
        </div>
      </header>

      <main className="contenido">
        <div className="intro">
          <h1>¿Te conviene lo que te ofrecen?</h1>
          <p>Escribe tus datos y lo que te ofrece la empresa al salir. Finiquito lo compara con lo que marca la Ley Federal del Trabajo y con lo que podrías reclamar si demandas, concepto por concepto y con su artículo.</p>
        </div>

        <div className="mesa">
          <div className="formulario no-imprimir">
            <section className="seccion">
              <h2>Tu trabajo</h2>
              <Campo etiqueta="Sueldo mensual" ayuda="El que recibías antes de impuestos.">
                <Numero valor={d.sueldoMensual} max={MAX_SUELDO} alCambiar={(n) => poner('sueldoMensual', n)} />
              </Campo>
              <div className="fila">
                <Campo etiqueta="Fecha de ingreso"><Fecha valor={d.ingreso} alCambiar={(v) => poner('ingreso', v)} /></Campo>
                <Campo etiqueta="Último día"><Fecha valor={d.salida} alCambiar={(v) => poner('salida', v)} /></Campo>
              </div>
              <Campo etiqueta="Cómo terminó" grupo>
                <Opciones nombre="Cómo terminó" valor={d.motivo} opciones={[['despido', 'Me despidieron'], ['renuncia', 'Renuncié']]} alCambiar={(v) => poner('motivo', v)} />
              </Campo>
              <Campo etiqueta="Contrato" grupo>
                <Opciones nombre="Contrato" valor={d.contrato} opciones={[['indeterminado', 'Por tiempo indeterminado'], ['determinado', 'Por tiempo determinado']]} alCambiar={(v) => poner('contrato', v)} />
              </Campo>
              <Campo etiqueta="Zona del salario mínimo" grupo ayuda="Topa la prima de antigüedad en dos salarios mínimos.">
                <Opciones nombre="Zona del salario mínimo" valor={d.zona} opciones={[['general', 'General'], ['frontera', 'Frontera norte']]} alCambiar={(v) => poner('zona', v)} />
              </Campo>
              {d.motivo === 'despido' && (
                <label className="casilla">
                  <input type="checkbox" checked={d.sinReinstalacion} onChange={(e) => poner('sinReinstalacion', e.target.checked)} />
                  <span>La empresa no quiere reinstalarme y la ley se lo permite <span className="tenue">(menos de un año, puesto de confianza, trato directo con el patrón y otros casos del art. 49)</span></span>
                </label>
              )}
            </section>

            <section className="seccion">
              <h2>Prestaciones</h2>
              <div className="fila">
                <Campo etiqueta="Días de aguinaldo" ayuda="Mínimo 15."><Numero valor={d.diasAguinaldo} max={365} alCambiar={(n) => poner('diasAguinaldo', n)} /></Campo>
                <Campo etiqueta="Prima vacacional (%)" ayuda="Mínimo 25 %."><Numero valor={d.primaVacacional} max={100} alCambiar={(n) => poner('primaVacacional', n)} /></Campo>
              </div>
              <div className="fila">
                <Campo etiqueta="Días de sueldo sin pagar"><Numero valor={d.diasPendientes} max={366} alCambiar={(n) => poner('diasPendientes', n)} /></Campo>
                <Campo etiqueta="Vacaciones ya tomadas" ayuda="Del año que corre."><Numero valor={d.vacacionesTomadas} max={60} alCambiar={(n) => poner('vacacionesTomadas', n)} /></Campo>
              </div>
              <Campo etiqueta="Vacaciones de años anteriores sin tomar"><Numero valor={d.vacacionesAnteriores} max={200} alCambiar={(n) => poner('vacacionesAnteriores', n)} /></Campo>
            </section>

            <section className="seccion">
              <h2>Lo que te ofrecen</h2>
              <Campo etiqueta="Cómo viene la oferta" grupo>
                <Opciones nombre="Cómo viene la oferta" valor={o.modo} opciones={[['total', 'Una cantidad'], ['conceptos', 'Por concepto']]} alCambiar={(v) => setO({ ...o, modo: v })} />
              </Campo>
              {o.modo === 'total' ? (
                <Campo etiqueta="Total que te ofrecen" ayuda="Antes de impuestos, como viene en el recibo.">
                  <Numero valor={o.total} max={MAX_MONTO} alCambiar={(n) => setO({ ...o, total: n })} />
                </Campo>
              ) : (
                CLAVES_OFERTA.map((k: ClaveOferta) => (
                  <Campo key={k} etiqueta={NOMBRE_OFERTA[k]}>
                    <Numero valor={o.conceptos[k] ?? 0} max={MAX_MONTO} alCambiar={(n) => setO({ ...o, conceptos: { ...o.conceptos, [k]: n } })} />
                  </Campo>
                ))
              )}
            </section>

            {d.motivo === 'despido' && (
              <section className="seccion">
                <h2>Si demandas</h2>
                <Campo etiqueta="Meses hasta que te paguen" ayuda="Desde el despido. Un juicio laboral puede durar más de un año.">
                  <Numero valor={j.meses} entero max={MAX_MESES} alCambiar={(n) => setJ({ ...j, meses: n })} />
                </Campo>
                <Campo etiqueta="Honorarios de quien te represente (%)" ayuda="La Procuraduría de la Defensa del Trabajo no cobra.">
                  <Numero valor={j.honorarios} max={100} alCambiar={(n) => setJ({ ...j, honorarios: n })} />
                </Campo>
              </section>
            )}
          </div>

          <div className="mesa__resultados resultados">
            {!r || !c || !isrLey ? (
              <p className="alerta alerta--error" role="alert">{error}</p>
            ) : (
              <>
                <Veredicto c={c} devengado={r.devengado} renuncia={d.motivo === 'renuncia'} />

                <div className="cifras cifras--comparar">
                  <div className="cifra cifra--principal">
                    <span className="cifra__nombre">Lo que marca la ley</span>
                    <span className="cifra__valor">{pesos(r.bruto)}</span>
                    <span className="cifra__nota">{pesos(isrLey.neto)} después de ISR</span>
                  </div>
                  <div className={`cifra ${c.veredicto === 'completa' ? '' : c.veredicto === 'parcial' ? 'cifra--aviso' : 'cifra--mal'}`}>
                    <span className="cifra__nombre">Lo que te ofrecen</span>
                    <span className="cifra__valor">{pesos(c.total)}</span>
                    <span className="cifra__nota">{pct(c.porcentaje)} de lo que marca la ley · {pesos(c.impuesto.neto)} después de ISR</span>
                  </div>
                  {dem && (
                    <div className="cifra">
                      <span className="cifra__nombre">Si demandas y ganas</span>
                      <span className="cifra__valor">{pesos(dem.despuesDeHonorarios)}</span>
                      <span className="cifra__nota">en {j.meses} {j.meses === 1 ? 'mes' : 'meses'}{dem.honorarios > 0 ? `, después de ${pesos(dem.honorarios)} de honorarios` : ''}; sin descontar ISR</span>
                    </div>
                  )}
                </div>

                <Barras ley={[r.devengado, r.separacion]} oferta={c.total} demanda={dem ? [r.devengado, r.separacion, dem.salariosVencidos + dem.intereses] : null} />

                <section className="bloque">
                  <h2>Concepto por concepto</h2>
                  <p className="bloque__nota">Salario diario de {pesos(r.diario)} (tu sueldo entre 30) e integrado de {pesos(r.integrado)}, con {r.antiguedad.cumplidos} años y {r.antiguedad.diasExtra} días de antigüedad.</p>
                  <div className="tabla-envoltura">
                    <table className="tabla">
                      <thead>
                        <tr>
                          <th scope="col">Concepto</th>
                          <th scope="col" className="num">Ley</th>
                          {o.modo === 'conceptos' && <th scope="col" className="num">Oferta</th>}
                          {o.modo === 'conceptos' && <th scope="col" className="num">Diferencia</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {(o.modo === 'conceptos' ? c.renglones : r.conceptos.map((x) => ({ clave: x.clave, nombre: x.nombre, ley: x.importe, oferta: 0, diferencia: 0 }))).map((x) => {
                          const legal = r.conceptos.find((y) => y.clave === x.clave);
                          return (
                            <tr key={x.clave}>
                              <th scope="row">
                                {x.nombre}
                                {legal && <span className="cuenta">{legal.cuenta} · {legal.fundamento}</span>}
                              </th>
                              <td className="num">{pesos(x.ley)}</td>
                              {o.modo === 'conceptos' && <td className="num">{pesos(x.oferta)}</td>}
                              {o.modo === 'conceptos' && <td className={`num ${x.diferencia < 0 ? 'negativo' : ''}`}>{x.diferencia > 0 ? '+' : ''}{pesos(x.diferencia)}</td>}
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr>
                          <th scope="row">Total</th>
                          <td className="num">{pesos(r.bruto)}</td>
                          {o.modo === 'conceptos' && <td className="num">{pesos(c.total)}</td>}
                          {o.modo === 'conceptos' && <td className={`num ${c.total < r.bruto ? 'negativo' : ''}`}>{c.total - r.bruto > 0 ? '+' : ''}{pesos(c.total - r.bruto)}</td>}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  {o.modo === 'total' && (
                    <p className="bloque__nota">Con una sola cantidad, Finiquito supone que primero paga lo que ya ganaste ({pesos(r.devengado)}) y que el resto es por la separación. Pide el desglose por escrito.</p>
                  )}
                </section>

                {dem && (
                  <section className="bloque">
                    <h2>Si demandas y el patrón no prueba la causa</h2>
                    <table className="tabla">
                      <tbody>
                        <tr><th scope="row">Lo que marca la ley<span className="cuenta">la misma liquidación de arriba</span></th><td className="num">{pesos(dem.liquidacion)}</td></tr>
                        <tr><th scope="row">Salarios vencidos<span className="cuenta">{dem.cuentas.salarios} · LFT art. 48, hasta 12 meses</span></th><td className="num">{pesos(dem.salariosVencidos)}</td></tr>
                        <tr><th scope="row">Intereses<span className="cuenta">{dem.cuentas.intereses} · LFT art. 48</span></th><td className="num">{pesos(dem.intereses)}</td></tr>
                        {dem.honorarios > 0 && <tr><th scope="row">Honorarios ({j.honorarios} %)</th><td className="num negativo">−{pesos(dem.honorarios)}</td></tr>}
                      </tbody>
                      <tfoot><tr><th scope="row">Te quedaría</th><td className="num">{pesos(dem.despuesDeHonorarios)}</td></tr></tfoot>
                    </table>
                    <p className="bloque__nota">Es lo que podrías reclamar si ganas, no lo que vas a recibir: el resultado depende de las pruebas, de lo que se acuerde en la conciliación y de cuánto tarde el juicio. Antes de demandar hay que pedir la conciliación (art. 684-B), que no debe pasar de 45 días (art. 684-D).</p>
                  </section>
                )}

                {plazo && (
                  <section className="bloque plazo-reclamar">
                    <h2>Tu plazo para reclamar</h2>
                    <p className="plazo-reclamar__fecha">{largo(plazo.vence)}</p>
                    <p>Tienes dos meses desde el día siguiente al despido ({largo(plazo.desde)}) para pedir la conciliación ante el Centro de Conciliación, o pierdes el derecho a reclamar (LFT art. 518). Presentar la solicitud detiene el plazo (art. 521).</p>
                    {plazo.motivo && <p className="tenue">Ese día es {plazo.motivo}: si el Centro no abre, vence el {largo(plazo.habil)} (art. 522). No esperes al último día.</p>}
                  </section>
                )}

                <section className="bloque">
                  <h2>Antes de firmar</h2>
                  <ul className="lista-revision">
                    <li>El convenio debe ser por escrito y decir qué pasó y qué derechos incluye (LFT art. 33).</li>
                    <li>Para que valga, se ratifica ante el Centro de Conciliación o el Tribunal, que lo aprueba solo si no renuncias a tus derechos.</li>
                    <li>Es nulo renunciar a salarios devengados, indemnizaciones y prestaciones ya ganadas, como sea que lo llamen.</li>
                    <li>Pide el recibo con cada concepto por separado y revisa que coincida con lo que te depositan.</li>
                    <li>La <a className="enlace" href="https://www.gob.mx/profedet" rel="noopener noreferrer" target="_blank">Procuraduría Federal de la Defensa del Trabajo</a> asesora gratis.</li>
                  </ul>
                </section>
              </>
            )}
          </div>
        </div>
      </main>

      <Aviso
        clave="finiquito:descargo:v1"
        nombre="Finiquito"
        fuenteOficial="un abogado laboral o la Procuraduría Federal de la Defensa del Trabajo"
        especificos={[
          <><strong>Es una estimación con la Ley Federal del Trabajo y las tablas de ISR de {TABLAS.anio}.</strong> Tu contrato, un contrato colectivo o la decisión de un tribunal pueden darte más o distinto.</>,
          <><strong>Lo que podrías reclamar en un juicio no es lo que vas a recibir.</strong> Depende de las pruebas, de la conciliación y de cuánto tarde.</>,
        ]}
      />

      <footer className="pie no-imprimir">
        <p>Finiquito trabaja en este navegador: tus datos no se envían a ningún servidor ni se guardan.</p>
        <p>Los resultados pueden no ser correctos: <button type="button" className="enlace-descargo" onClick={abrirDescargo}>descargo de responsabilidad</button>. <a href="https://github.com/ChristianIvanDev/finiquito" rel="noopener" target="_blank">Código en GitHub</a></p>
      </footer>
    </div>
  );
}

function Veredicto({ c, devengado, renuncia }: { c: ReturnType<typeof comparar>; devengado: number; renuncia: boolean }) {
  if (c.veredicto === 'sinOferta') return <p className="alerta alerta--aviso">Escribe lo que te ofrecen para compararlo.</p>;
  if (c.veredicto === 'menosQueDevengado') {
    return (
      <p className="alerta alerta--error" role="status">
        <strong>La oferta no cubre ni lo que ya ganaste.</strong>{' '}
        {c.devengadosIncompletos.length
          ? `Le falta en: ${c.devengadosIncompletos.map((x) => x.nombre.toLowerCase()).join(', ')}.`
          : `Lo devengado suma ${pesos(devengado)}.`}{' '}
        Te lo deben aunque {renuncia ? 'hayas renunciado' : 'el despido fuera justificado'}, y renunciar a ello es nulo (LFT art. 33).
      </p>
    );
  }
  if (c.veredicto === 'parcial') {
    return (
      <p className="alerta alerta--aviso" role="status">
        <strong>Cubre lo que ya ganaste y {pct(c.porcentajeSeparacion)} de la indemnización.</strong> Faltan {pesos(c.falta)} para llegar a lo que marca la ley.
      </p>
    );
  }
  return <p className="alerta alerta--bien" role="status"><strong>La oferta cubre lo que marca la ley.</strong> Revisa que el recibo lo desglose y que te depositen lo mismo.</p>;
}

const SERIES = ['Lo ya ganado', 'Primas e indemnización', 'Salarios vencidos e intereses'];

/** Barras horizontales con el desglose de cada escenario, en la misma escala. */
function Barras({ ley, oferta, demanda }: { ley: number[]; oferta: number; demanda: number[] | null }) {
  const filas: { nombre: string; partes: number[] }[] = [
    { nombre: 'Ley', partes: ley },
    { nombre: 'Oferta', partes: [oferta] },
    ...(demanda ? [{ nombre: 'Demanda', partes: demanda }] : []),
  ];
  const max = Math.max(1, ...filas.map((f) => f.partes.reduce((a, b) => a + b, 0)));
  const usadas = demanda ? SERIES : SERIES.slice(0, 2);
  return (
    <figure className="barras" aria-label="Comparación de lo que marca la ley, la oferta y lo que podrías reclamar">
      <div className="leyenda">
        {usadas.map((s, i) => <span key={s}><span className={`muestra muestra--${i + 1}`} aria-hidden="true" />{s}</span>)}
        <span><span className="muestra muestra--oferta" aria-hidden="true" />Oferta</span>
      </div>
      {filas.map((f) => {
        const total = f.partes.reduce((a, b) => a + b, 0);
        return (
          <div key={f.nombre} className="barras__fila">
            <span className="barras__nombre">{f.nombre}</span>
            <div className="barras__pista">
              {f.partes.map((p, i) =>
                p > 0 ? (
                  <span
                    key={i}
                    className={`barras__parte ${f.nombre === 'Oferta' ? 'barras__parte--oferta' : `serie-${i + 1}`}`}
                    style={{ width: `${(p / max) * 100}%` }}
                    title={`${f.nombre === 'Oferta' ? 'Oferta' : SERIES[i]}: ${pesos(p)}`}
                  />
                ) : null,
              )}
            </div>
            <span className="barras__total">{pesos(total)}</span>
          </div>
        );
      })}
    </figure>
  );
}
