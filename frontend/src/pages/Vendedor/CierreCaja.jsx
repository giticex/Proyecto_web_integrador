import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, CircleCheck, Lock, Printer, TrendingUp } from 'lucide-react';
import { cajaService } from '../../services/api';
import { fechaHora, mensajeErrorCaja, soles } from '../../utils/caja';

export default function CierreCaja() {
  const navigate = useNavigate();

  const [caja, setCaja] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [contado, setContado] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [reporte, setReporte] = useState(null);

  const cargarCaja = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const activa = await cajaService.activa();
      setCaja(activa || null);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarCaja();
  }, [cargarCaja]);

  const esperado = Number(caja?.montoEsperado || 0);
  const fisico = Number(contado || 0);
  const diferencia = contado === '' ? 0 : fisico - esperado;
  const cuadrado = Math.abs(diferencia) < 0.01;

  async function cerrarTurno() {
    setError('');
    if (!caja) {
      setError('No hay una caja abierta para cerrar.');
      return;
    }
    if (contado === '' || Number.isNaN(Number(contado)) || Number(contado) < 0) {
      setError('Ingresa el monto de efectivo contado antes de cerrar el turno.');
      return;
    }

    setEnviando(true);
    try {
      const cerrada = await cajaService.cerrar(caja.idCaja, {
        montoDeclarado: Number(contado),
        observaciones: observaciones.trim() || null
      });
      setCaja(cerrada);
      setReporte(cerrada);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) {
    return <section className="panelVacio">Consultando la caja activa...</section>;
  }

  if (!caja && !reporte) {
    return (
      <section className="tzView">
        <div className="tzHero">
          <div>
            <span className="tzHeroTag">Operaciones de caja</span>
            <h2>Arqueo y Cierre de Caja</h2>
            <p>No hay una caja abierta en este momento.</p>
          </div>
          <Lock size={42} />
        </div>
        {error && <div className="tzCard tzError">{error}</div>}
        <div className="tzCard tzAviso">
          <span>Primero debes realizar la apertura de caja para poder cerrarla.</span>
          <button type="button" className="tzBtn tzBtnPrimary" onClick={() => navigate('/apertura')}>
            Ir a Apertura de Caja
          </button>
        </div>
      </section>
    );
  }

  if (reporte) {
    return (
      <section className="tzView">
        <div className="tzHero">
          <div>
            <span className="tzHeroTag">Reporte Z</span>
            <h2>Turno cerrado correctamente</h2>
            <p>El cierre quedó registrado en la base de datos y ya puede auditarse.</p>
          </div>
          <CircleCheck size={42} />
        </div>

        <div className="tzReporteZ">
          <div className="tzReporteZHead">
            <strong>TECHZONE - REPORTE Z</strong>
            <span>{fechaHora(reporte.fechaCierre)}</span>
          </div>
          <div className="tzStat"><span>Caja</span><strong>#{reporte.idCaja}</strong></div>
          <div className="tzStat"><span>Cajero</span><strong>{reporte.cajero || reporte.usuario}</strong></div>
          <div className="tzStat"><span>Ventas del turno</span><strong>{reporte.cantidadVentas}</strong></div>
          <div className="tzStat"><span>Fondo inicial</span><strong>{soles(reporte.montoInicial)}</strong></div>
          <div className="tzStat"><span>Ventas en efectivo</span><strong>{soles(reporte.ventasEfectivo)}</strong></div>
          <div className="tzStat"><span>Ingresos de caja</span><strong>{soles(reporte.ingresos)}</strong></div>
          <div className="tzStat"><span>Egresos de caja</span><strong>{soles(reporte.egresos)}</strong></div>
          <div className="tzStat"><span>Efectivo esperado</span><strong>{soles(reporte.montoEsperado)}</strong></div>
          <div className="tzStat"><span>Efectivo contado</span><strong>{soles(reporte.montoDeclarado)}</strong></div>
          <div className={`tzDiferencia ${Math.abs(Number(reporte.diferencia || 0)) < 0.01 ? 'tzDifOk' : 'tzDifBad'}`}>
            <span>DIFERENCIA</span>
            <strong>{soles(reporte.diferencia)}</strong>
          </div>
          <div className="tzBtnRow">
            <button type="button" className="tzBtn tzBtnPrimary" onClick={() => window.print()}>
              <Printer size={18} /> Imprimir Reporte
            </button>
            <button type="button" className="tzBtn tzBtnGhost" onClick={() => navigate('/apertura')}>
              Nueva Apertura
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="tzView">
      <div className="tzHero">
        <div>
          <span className="tzHeroTag">Operaciones de caja</span>
          <h2>Arqueo y Cierre de Caja</h2>
          <p>Concilia el efectivo contado con el monto calculado por el sistema.</p>
        </div>
        <Lock size={42} />
      </div>

      <div className="tzGrid2">
        <div className="tzCard">
          <h3 className="tzCardTitle">
            <Banknote size={20} /> Conteo físico
          </h3>
          <div className="tzField">
            <label>
              <Banknote size={14} /> Efectivo contado (S/)
            </label>
            <div className="tzMoney tzMoneyLight">
              <span>S/</span>
              <input
                inputMode="decimal"
                value={contado}
                onChange={(e) => {
                  setContado(e.target.value.replace(/[^0-9.]/g, ''));
                  setError('');
                }}
                placeholder="0.00"
                disabled={enviando}
              />
            </div>
          </div>
          <div className="tzField">
            <label>Observaciones del arqueo</label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              maxLength={255}
              placeholder="Ej.: faltante por vuelto, billetes retirados..."
              disabled={enviando}
            />
          </div>
        </div>

        <div className="tzCardDark">
          <h3 className="tzCardTitle">
            <TrendingUp size={20} /> Resumen del sistema
          </h3>
          <div className="tzStat"><span>Caja / cajero</span><strong>#{caja.idCaja} · {caja.cajero || caja.usuario}</strong></div>
          <div className="tzStat"><span>Apertura</span><strong>{fechaHora(caja.fechaApertura)}</strong></div>
          <div className="tzStat"><span>Fondo inicial</span><strong>{soles(caja.montoInicial)}</strong></div>
          <div className="tzStat"><span>Ventas del turno</span><strong>{soles(caja.totalVentas)} ({caja.cantidadVentas})</strong></div>
          <div className="tzStat"><span>Ventas en efectivo</span><strong>{soles(caja.ventasEfectivo)}</strong></div>
          <div className="tzStat"><span>Ingresos</span><strong>{soles(caja.ingresos)}</strong></div>
          <div className="tzStat"><span>Egresos</span><strong>{soles(caja.egresos)}</strong></div>
          <div className="tzStat tzStatTotal"><span>Efectivo esperado</span><strong>{soles(esperado)}</strong></div>
        </div>
      </div>

      <div className={`tzDiferencia ${cuadrado ? 'tzDifOk' : 'tzDifBad'}`}>
        <span>DIFERENCIA (FÍSICO - SISTEMA)</span>
        <strong>{soles(diferencia)}</strong>
      </div>

      {error && <div className="tzCard tzError">{error}</div>}

      <button
        type="button"
        className="tzBtn tzBtnGreen tzBtnFull"
        disabled={enviando}
        onClick={cerrarTurno}
      >
        <Printer size={18} />
        {enviando ? ' CERRANDO TURNO...' : ' IMPRIMIR TIRILLA DE CIERRE (REPORTE Z) Y CERRAR TURNO'}
      </button>
    </section>
  );
}
