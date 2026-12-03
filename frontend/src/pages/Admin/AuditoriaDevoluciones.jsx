import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, FileWarning, RefreshCw, RotateCcw, TrendingDown } from 'lucide-react';
import { devolucionService, notaCreditoService, ventaService } from '../../services/api';
import { fechaHora, mensajeErrorCaja, soles } from '../../utils/caja';
import NotaCreditoModal from '../../components/NotaCreditoModal';

/**
 * Auditoria global de devoluciones y notas de credito (ADMIN / SUPER_ADMIN).
 * Consume GET /api/devoluciones y GET /api/notas-credito sin estado local.
 */
export default function AuditoriaDevoluciones() {
  const navigate = useNavigate();
  const [notas, setNotas] = useState([]);
  const [devoluciones, setDevoluciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [pestana, setPestana] = useState('devoluciones');
  const [notaSel, setNotaSel] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [dataNotas, dataDevoluciones] = await Promise.all([
        notaCreditoService.listar(),
        devolucionService.listar()
      ]);
      setNotas(dataNotas || []);
      setDevoluciones(dataDevoluciones || []);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const totalReembolsado = useMemo(
    () => notas.reduce((acc, n) => acc + Number(n.total || 0), 0),
    [notas]
  );

  async function verComprobante(devolucion) {
    // El comprobante de venta se reconstruye con los datos de la venta real.
    try {
      const venta = await ventaService.buscar(devolucion.idVenta);
      navigate('/comprobante', { state: { venta } });
    } catch (err) {
      setError(mensajeErrorCaja(err));
    }
  }

  return (
    <section className="tzView">
      <div className="tzHero">
        <div>
          <span className="tzHeroTag">Control fiscal</span>
          <h2>Gestión de Devoluciones</h2>
          <p>Auditoría global de devoluciones y notas de crédito emitidas.</p>
        </div>
        <RotateCcw size={42} />
      </div>

      {error && <div className="tzCard tzError">{error}</div>}

      <div className="tzBtnRow" style={{ marginBottom: 12 }}>
        <button type="button" className="tzBtn tzBtnGhost" onClick={cargar} disabled={cargando}>
          <RefreshCw size={16} /> {cargando ? 'Actualizando...' : 'Actualizar'}
        </button>
      </div>

      <div className="tzGrid2">
        <div className="tzCard">
          <h3 className="tzCardTitle"><FileWarning size={18} /> Notas de crédito emitidas</h3>
          <div className="tzStat"><span>Devoluciones registradas</span><strong>{devoluciones.length}</strong></div>
          <div className="tzStat"><span>Cantidad de notas</span><strong>{notas.length}</strong></div>
        </div>
        <div className="tzCardDark">
          <h3 className="tzCardTitle"><TrendingDown size={18} /> Impacto acumulado</h3>
          <div className="tzStat tzStatTotal">
            <span>Total reembolsado</span>
            <strong>{soles(totalReembolsado)}</strong>
          </div>
        </div>
      </div>

      <div className="tzTabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'devoluciones'}
          className={`tzTab ${pestana === 'devoluciones' ? 'activo' : ''}`}
          onClick={() => setPestana('devoluciones')}
        >
          <RotateCcw size={16} /> Devoluciones
          <span className="tzTabBadge">{devoluciones.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'notas'}
          className={`tzTab ${pestana === 'notas' ? 'activo' : ''}`}
          onClick={() => setPestana('notas')}
        >
          <FileWarning size={16} /> Notas de crédito
          <span className="tzTabBadge">{notas.length}</span>
        </button>
      </div>

      {pestana === 'devoluciones' && (
        <div className="tzCard">
          <h3 className="tzCardTitle"><RotateCcw size={18} /> Historial de devoluciones</h3>
          {cargando ? (
            <div className="tzEmpty">Consultando devoluciones...</div>
          ) : devoluciones.length === 0 ? (
            <div className="tzEmpty">Aún no se han registrado devoluciones.</div>
          ) : (
            <table className="tzTable">
              <thead>
                <tr>
                  <th>Devolución</th>
                  <th>Comprobante original</th>
                  <th>Cliente</th>
                  <th>Motivo</th>
                  <th>Ítems</th>
                  <th>Nota de crédito</th>
                  <th>Fecha</th>
                  <th>Total</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {devoluciones.map((d) => (
                  <tr key={d.idDevolucion}>
                    <td><strong>#{d.idDevolucion}</strong></td>
                    <td>{d.numeroDocumentoVenta}</td>
                    <td>{d.cliente}</td>
                    <td>{d.motivo}</td>
                    <td>{d.items?.length || 0}</td>
                    <td>
                      {d.notaCredito ? (
                        <button
                          type="button"
                          className="tzBtn tzBtnGhost tzBtnMini"
                          onClick={() => setNotaSel(d.notaCredito)}
                        >
                          {d.notaCredito.numero}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{fechaHora(d.fechaRegistro)}</td>
                    <td>{soles(d.monto)}</td>
                    <td>
                      <button
                        type="button"
                        className="tzBtn tzBtnPrimary tzBtnMini"
                        onClick={() => verComprobante(d)}
                      >
                        <Eye size={14} /> Comprobante
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {pestana === 'notas' && (
        <div className="tzCard">
          <h3 className="tzCardTitle"><FileWarning size={18} /> Notas de crédito emitidas</h3>
          {cargando ? (
            <div className="tzEmpty">Consultando notas de crédito...</div>
          ) : notas.length === 0 ? (
            <div className="tzEmpty">Aún no se han emitido notas de crédito.</div>
          ) : (
            <table className="tzTable">
              <thead>
                <tr>
                  <th>Nota</th>
                  <th>Comprobante original</th>
                  <th>Cliente</th>
                  <th>Motivo</th>
                  <th>Fecha</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {notas.map((n) => (
                  <tr key={n.idNotaCredito}>
                    <td><strong>{n.numero}</strong></td>
                    <td>{n.numeroDocumentoVenta}</td>
                    <td>{n.cliente}</td>
                    <td>{n.motivo}</td>
                    <td>{fechaHora(n.fechaEmision)}</td>
                    <td>{soles(n.total)}</td>
                    <td>
                      <span className={`tzPill ${n.estado === 'ANULADA' ? 'tzPillBad' : 'tzPillOk'}`}>
                        {n.estado || 'EMITIDA'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="tzBtn tzBtnGhost tzBtnMini"
                        onClick={() => setNotaSel(n)}
                      >
                        <Eye size={14} /> Ver detalle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {notaSel && <NotaCreditoModal nota={notaSel} onClose={() => setNotaSel(null)} />}
    </section>
  );
}
