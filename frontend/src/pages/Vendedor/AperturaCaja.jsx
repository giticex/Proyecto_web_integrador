import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, CircleCheck, Unlock, UserRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cajaService } from '../../services/api';
import { fechaHora, mensajeErrorCaja, soles } from '../../utils/caja';

export default function AperturaCaja() {
  const { sesion } = useApp();
  const navigate = useNavigate();

  const [cajaActual, setCajaActual] = useState(null);
  const [cargandoCaja, setCargandoCaja] = useState(true);
  const [fondo, setFondo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cajero =
    `${sesion?.nombre || ''} ${sesion?.apellido || ''}`.trim() ||
    sesion?.usuario ||
    'Cajero';
  const ahora = new Date();

  const consultarCajaActiva = useCallback(async () => {
    setCargandoCaja(true);
    setError('');
    try {
      const caja = await cajaService.activa();
      setCajaActual(caja || null);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setCargandoCaja(false);
    }
  }, []);

  useEffect(() => {
    consultarCajaActiva();
  }, [consultarCajaActiva]);

  async function abrir(e) {
    e.preventDefault();
    setError('');
    setExito('');

    const monto = Number(fondo);
    if (fondo === '' || Number.isNaN(monto) || monto < 0) {
      setError('Ingresa un monto de fondo inicial válido.');
      return;
    }

    setEnviando(true);
    try {
      const caja = await cajaService.abrir({
        montoInicial: monto,
        observaciones: observaciones.trim() || null
      });
      setCajaActual(caja);
      setExito(`Caja #${caja.idCaja} abierta con ${soles(caja.montoInicial)} de fondo inicial.`);
      setFondo('');
      setObservaciones('');
      setTimeout(() => navigate('/pos'), 900);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tzView">
      <div className="tzHero">
        <div>
          <span className="tzHeroTag">Operaciones de caja</span>
          <h2>Apertura de Caja</h2>
          <p>Declara el fondo inicial en efectivo para iniciar el turno de ventas.</p>
        </div>
        <Unlock size={42} />
      </div>

      {cargandoCaja ? (
        <div className="tzCard tzEmpty">Consultando la caja activa en el servidor...</div>
      ) : (
        cajaActual && (
          <div className="tzCard tzAviso">
            <span>
              Ya existe una caja abierta (#{cajaActual.idCaja}) por{' '}
              <strong>{cajaActual.cajero || cajaActual.usuario}</strong> desde{' '}
              <strong>{fechaHora(cajaActual.fechaApertura)}</strong> con fondo de{' '}
              <strong>{soles(cajaActual.montoInicial)}</strong>.
            </span>
            <button type="button" className="tzBtn tzBtnPrimary" onClick={() => navigate('/pos')}>
              Ir al Punto de Venta
            </button>
          </div>
        )
      )}

      {exito && (
        <div className="tzCard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CircleCheck size={20} /> {exito}
        </div>
      )}

      <form className="tzCardDark tzFormCentrada" onSubmit={abrir}>
        <div className="tzField">
          <label>Fecha y hora de apertura</label>
          <div className="tzReadonly">
            <CalendarClock size={16} /> {fechaHora(ahora)}
          </div>
        </div>

        <div className="tzField">
          <label>Cajero responsable</label>
          <div className="tzReadonly">
            <UserRound size={16} /> {cajero}
          </div>
        </div>

        <div className="tzField">
          <label>Fondo inicial en efectivo (S/)</label>
          <div className="tzMoney">
            <span>S/</span>
            <input
              inputMode="decimal"
              value={fondo}
              onChange={(e) => {
                setFondo(e.target.value.replace(/[^0-9.]/g, ''));
                setError('');
              }}
              placeholder="0.00"
              disabled={enviando || Boolean(cajaActual)}
            />
          </div>
        </div>

        <div className="tzField">
          <label>Observaciones / desglose de billetes</label>
          <textarea
            rows={3}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Ej.: 2 billetes de 100, 4 de 50, 10 de 20..."
            maxLength={255}
            disabled={enviando || Boolean(cajaActual)}
          />
        </div>

        {error && <div className="tzError">{error}</div>}

        <button
          type="submit"
          className="tzBtn tzBtnGreen tzBtnFull"
          disabled={enviando || Boolean(cajaActual)}
        >
          <Unlock size={18} />
          {enviando ? ' ABRIENDO CAJA...' : ' ABRIR CAJA E INICIAR VENTAS'}
        </button>
      </form>
    </section>
  );
}
