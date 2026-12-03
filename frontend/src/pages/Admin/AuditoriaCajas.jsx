import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Banknote, ChevronDown, ChevronUp, Landmark, RefreshCw, TriangleAlert } from 'lucide-react';
import { cajaService } from '../../services/api';
import { fechaHora, mensajeErrorCaja, soles } from '../../utils/caja';

/**
 * Auditoria global de cajas (ADMIN / SUPER_ADMIN).
 * Lista todas las cajas desde GET /api/cajas y amplia el detalle de cada turno
 * con GET /api/cajas/{id} (movimientos, ventas, egresos y montos).
 */
export default function AuditoriaCajas() {
  const [cajas, setCajas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [idExpandida, setIdExpandida] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const data = await cajaService.listar();
      setCajas(data || []);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function verDetalle(caja) {
    if (idExpandida === caja.idCaja) {
      setIdExpandida(null);
      setDetalle(null);
      return;
    }
    setIdExpandida(caja.idCaja);
    setDetalle(caja);
    setCargandoDetalle(true);
    try {
      const completa = await cajaService.buscar(caja.idCaja);
      setDetalle(completa || caja);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setCargandoDetalle(false);
    }
  }

  const abiertas = useMemo(() => cajas.filter((c) => c.estado === 'ABIERTA'), [cajas]);
  const cerradas = useMemo(() => cajas.filter((c) => c.estado === 'CERRADA'), [cajas]);

  const totalFaltantes = cerradas
    .filter((c) => Number(c.diferencia) < -0.01)
    .reduce((acc, c) => acc + Number(c.diferencia), 0);
  const totalSobrantes = cerradas
    .filter((c) => Number(c.diferencia) > 0.01)
    .reduce((acc, c) => acc + Number(c.diferencia), 0);

  return (
    <section className="tzView">
      <div className="tzHero">
        <div>
          <span className="tzHeroTag">Control fiscal</span>
          <h2>Auditoría de Cajas</h2>
          <p>Todos los turnos (abiertos y cerrados) con arqueo, egresos por devolución y diferencia.</p>
        </div>
        <Landmark size={42} />
      </div>

      {error && <div className="tzCard tzError">{error}</div>}

      <div className="tzBtnRow" style={{ marginBottom: 12 }}>
        <button type="button" className="tzBtn tzBtnGhost" onClick={cargar} disabled={cargando}>
          <RefreshCw size={16} /> {cargando ? 'Actualizando...' : 'Actualizar'}
        </button>
      </div>

      <div className="tzGrid2">
        <div className="tzCard">
          <h3 className="tzCardTitle"><Landmark size={18} /> Turno actual</h3>
          {cargando ? (
            <div className="tzEmpty">Consultando cajas en el servidor...</div>
          ) : abiertas.length === 0 ? (
            <div className="tzEmpty">No hay cajas abiertas en este momento.</div>
          ) : (
            abiertas.map((abierta) => (
              <div key={abierta.idCaja} style={{ marginBottom: 10 }}>
                <div className="tzStat"><span>Caja</span><strong>#{abierta.idCaja} · {abierta.cajero || abierta.usuario}</strong></div>
                <div className="tzStat"><span>Apertura</span><strong>{fechaHora(abierta.fechaApertura)}</strong></div>
                <div className="tzStat"><span>Fondo inicial</span><strong>{soles(abierta.montoInicial)}</strong></div>
                <div className="tzStat"><span>Ventas del turno</span><strong>{soles(abierta.totalVentas)} ({abierta.cantidadVentas})</strong></div>
                <div className="tzStat"><span>Efectivo esperado</span><strong>{soles(abierta.montoEsperado)}</strong></div>
                <div className="tzStat tzStatTotal"><span>Estado</span><strong>CAJA ABIERTA</strong></div>
              </div>
            ))
          )}
        </div>

        <div className="tzCardDark">
          <h3 className="tzCardTitle"><RefreshCw size={18} /> Resumen de cierres</h3>
          <div className="tzStat"><span>Turnos registrados</span><strong>{cajas.length}</strong></div>
          <div className="tzStat"><span>Turnos abiertos</span><strong>{abiertas.length}</strong></div>
          <div className="tzStat"><span>Turnos cerrados</span><strong>{cerradas.length}</strong></div>
          <div className="tzStat"><span>Total faltantes</span><strong>{soles(totalFaltantes)}</strong></div>
          <div className="tzStat tzStatTotal"><span>Total sobrantes</span><strong>{soles(totalSobrantes)}</strong></div>
        </div>
      </div>

      <div className="tzCard">
        <h3 className="tzCardTitle"><TriangleAlert size={18} /> Historial de turnos</h3>
        {cargando ? (
          <div className="tzEmpty">Cargando historial...</div>
        ) : cajas.length === 0 ? (
          <div className="tzEmpty">Aún no se registran cajas en el sistema.</div>
        ) : (
          <table className="tzTable">
            <thead>
              <tr>
                <th>Caja</th>
                <th>Apertura / cierre</th>
                <th>Cajero</th>
                <th>Fondo</th>
                <th>Ventas</th>
                <th>Egresos</th>
                <th>Esperado</th>
                <th>Real</th>
                <th>Diferencia</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {cajas.map((c) => {
                const dif = Number(c.diferencia || 0);
                const cerrada = c.estado === 'CERRADA';
                const ok = cerrada && Math.abs(dif) < 0.01;
                const expandida = idExpandida === c.idCaja;
                const fila = expandida && detalle ? detalle : c;
                return (
                  <Fragment key={c.idCaja}>
                    <tr className={cerrada && !ok ? 'tzFilaAlerta' : ''}>
                      <td><strong>#{c.idCaja}</strong></td>
                      <td>
                        {fechaHora(c.fechaApertura)}
                        {c.fechaCierre && <><br /><small>{fechaHora(c.fechaCierre)}</small></>}
                      </td>
                      <td>{c.cajero || c.usuario}</td>
                      <td>{soles(c.montoInicial)}</td>
                      <td>{soles(c.totalVentas)} ({c.cantidadVentas})</td>
                      <td>{soles(c.egresos)}</td>
                      <td>{soles(c.montoEsperado)}</td>
                      <td>{cerrada ? soles(c.montoDeclarado) : '—'}</td>
                      <td>
                        {cerrada ? (
                          <span className={ok ? 'tzPill tzPillOk' : 'tzPill tzPillBad'}>
                            {ok ? 'CUADRADO' : dif < 0 ? 'FALTANTE' : 'SOBRANTE'} · {soles(dif)}
                          </span>
                        ) : (
                          <span className="tzPill">ABIERTA</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="tzBtn tzBtnGhost tzBtnMini"
                          onClick={() => verDetalle(c)}
                        >
                          {expandida ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Ver
                        </button>
                      </td>
                    </tr>

                    {expandida && (
                      <tr key={`det-${c.idCaja}`}>
                        <td colSpan={10} style={{ background: '#f8fafc' }}>
                          {cargandoDetalle ? (
                            <span>Cargando detalle de la caja #{c.idCaja}...</span>
                          ) : (
                            <div style={{ display: 'grid', gap: 6, padding: '6px 2px' }}>
                              <div className="tzStat"><span>Cajero responsable</span><strong>{fila.cajero || fila.usuario}</strong></div>
                              <div className="tzStat"><span>Monto inicial</span><strong>{soles(fila.montoInicial)}</strong></div>
                              <div className="tzStat"><span>Ventas del turno</span><strong>{soles(fila.totalVentas)} · {fila.cantidadVentas} ventas</strong></div>
                              <div className="tzStat"><span>Ventas en efectivo</span><strong>{soles(fila.ventasEfectivo)}</strong></div>
                              <div className="tzStat"><span>Ingresos manuales</span><strong>{soles(fila.ingresos)}</strong></div>
                              <div className="tzStat"><span>Egresos (devoluciones / retiros)</span><strong>{soles(fila.egresos)}</strong></div>
                              <div className="tzStat"><span>Monto esperado</span><strong>{soles(fila.montoEsperado)}</strong></div>
                              <div className="tzStat"><span>Monto real declarado</span><strong>{fila.montoDeclarado != null ? soles(fila.montoDeclarado) : '—'}</strong></div>
                              <div className="tzStat"><span>Diferencia</span><strong>{fila.diferencia != null ? soles(fila.diferencia) : '—'}</strong></div>
                              {fila.observaciones && (
                                <div className="tzStat"><span>Observaciones</span><strong>{fila.observaciones}</strong></div>
                              )}
                              {fila.movimientos?.length > 0 && (
                                <div className="tzStat">
                                  <span><Banknote size={14} /> Movimientos de caja</span>
                                  <strong>{fila.movimientos.length}</strong>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
