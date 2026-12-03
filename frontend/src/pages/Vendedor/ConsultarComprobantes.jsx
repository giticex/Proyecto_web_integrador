import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileCheck2,
  History,
  Printer,
  ReceiptText,
  RefreshCw,
  Search
} from 'lucide-react';
import { devolucionService, notaCreditoService, ventaService } from '../../services/api';
import { fechaHora, mensajeErrorCaja, soles } from '../../utils/caja';
import { useApp } from '../../context/AppContext';
import NotaCreditoModal from '../../components/NotaCreditoModal';
import ComprobanteVentaModal from '../../components/ComprobanteVentaModal';

const etiquetaComprobante = (venta) =>
  venta?.numeroDocumento || venta?.numeroComprobante || venta?.idVenta?.substring(0, 8) || '—';

const PESTANAS = {
  COMPROBANTES: 'comprobantes',
  NOTAS: 'notas'
};

export default function ConsultarComprobantes() {
  const { sesion } = useApp();
  const esCliente = sesion?.rol === 'CLIENTE';

  const [pestana, setPestana] = useState(PESTANAS.COMPROBANTES);
  const [ventas, setVentas] = useState([]);
  const [notas, setNotas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [error, setError] = useState('');
  const [notaSel, setNotaSel] = useState(null);
  const [devolucionSel, setDevolucionSel] = useState(null);
  const [cargandoDevolucion, setCargandoDevolucion] = useState(false);
  const [ventaSel, setVentaSel] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      // El cliente solo ve sus propios comprobantes y notas de credito.
      const [dataVentas, dataNotas] = await Promise.all([
        esCliente ? ventaService.historialCliente(sesion.usuario) : ventaService.listar(),
        esCliente ? notaCreditoService.mias() : notaCreditoService.listar()
      ]);
      setVentas(dataVentas || []);
      setNotas(dataNotas || []);
    } catch (e) {
      setError(mensajeErrorCaja(e));
    } finally {
      setCargando(false);
    }
  }, [esCliente, sesion?.usuario]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const hoy = new Date().toDateString();
  // El personal ve los comprobantes del dia; el cliente ve todo su historial.
  const baseVentas = useMemo(
    () =>
      esCliente
        ? ventas
        : ventas.filter((v) => new Date(v.fechaEmision).toDateString() === hoy),
    [ventas, esCliente, hoy]
  );

  const limpiar = filtro.replace(/\s+/g, '').toUpperCase();
  const texto = filtro.trim().toLowerCase();

  const listaVentas = limpiar
    ? baseVentas.filter(
        (v) =>
          etiquetaComprobante(v).replace(/\s+/g, '').toUpperCase().includes(limpiar) ||
          String(v.cliente || '').toLowerCase().includes(texto)
      )
    : baseVentas;

  const listaNotas = limpiar
    ? notas.filter(
        (n) =>
          String(n.numero || '').replace(/\s+/g, '').toUpperCase().includes(limpiar) ||
          String(n.numeroDocumentoVenta || '').replace(/\s+/g, '').toUpperCase().includes(limpiar) ||
          String(n.cliente || '').toLowerCase().includes(texto) ||
          String(n.motivo || '').toLowerCase().includes(texto)
      )
    : notas;

  const totalAcreditado = listaNotas.reduce((acc, n) => acc + Number(n.total || 0), 0);

  function reimprimir(venta) {
    setVentaSel(venta);
  }

  /**
   * Abre la nota y completa los items reembolsados consultando la devolucion de
   * la venta (GET /api/devoluciones/venta/{idVenta}) que la origino.
   */
  async function abrirNota(nota) {
    setNotaSel(nota);
    setDevolucionSel(null);
    if (!nota?.idVenta) return;

    setCargandoDevolucion(true);
    try {
      const devoluciones = await devolucionService.porVenta(nota.idVenta);
      const asociada =
        (devoluciones || []).find((d) => d.notaCredito?.idNotaCredito === nota.idNotaCredito) ||
        (devoluciones || [])[0] ||
        null;
      setDevolucionSel(asociada);
    } catch {
      // Si no hay permiso o no existe la devolucion, la nota se muestra sola.
      setDevolucionSel(null);
    } finally {
      setCargandoDevolucion(false);
    }
  }

  function cerrarNota() {
    setNotaSel(null);
    setDevolucionSel(null);
  }

  return (
    <section className="tzView">
      <div className="tzHero">
        <div>
          <span className="tzHeroTag">Post-venta</span>
          <h2>{esCliente ? 'Mis Comprobantes' : 'Consultar Comprobantes'}</h2>
          <p>
            {esCliente
              ? 'Tus boletas, facturas y notas de crédito emitidas.'
              : 'Reimpresión de tickets del día y consulta de notas de crédito.'}
          </p>
        </div>
        <ReceiptText size={42} />
      </div>

      <div className="tzTabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={pestana === PESTANAS.COMPROBANTES}
          className={`tzTab ${pestana === PESTANAS.COMPROBANTES ? 'activo' : ''}`}
          onClick={() => setPestana(PESTANAS.COMPROBANTES)}
        >
          <ReceiptText size={16} /> Comprobantes de venta
          <span className="tzTabBadge">{listaVentas.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pestana === PESTANAS.NOTAS}
          className={`tzTab ${pestana === PESTANAS.NOTAS ? 'activo' : ''}`}
          onClick={() => setPestana(PESTANAS.NOTAS)}
        >
          <FileCheck2 size={16} /> Notas de crédito
          <span className="tzTabBadge">{listaNotas.length}</span>
        </button>
      </div>

      <div className="tzSearchBar">
        <Search size={20} />
        <input
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder={
            pestana === PESTANAS.NOTAS
              ? 'Filtrar por nota (ej. B001-00000001), comprobante o cliente...'
              : 'Filtrar por comprobante (ej. B001-00000001) o cliente...'
          }
        />
        <button type="button" className="tzBtn tzBtnGhost" onClick={cargar} disabled={cargando}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {error && <div className="tzCard tzError">{error}</div>}

      {pestana === PESTANAS.COMPROBANTES && (
        <div className="tzCard">
          {cargando ? (
            <div className="tzEmpty">Cargando comprobantes...</div>
          ) : listaVentas.length === 0 ? (
            <div className="tzEmpty">
              {esCliente
                ? 'Aún no tienes comprobantes emitidos.'
                : 'No hay comprobantes emitidos hoy que coincidan.'}
            </div>
          ) : (
            <table className="tzTable">
              <thead>
                <tr>
                  <th>Comprobante</th>
                  <th>Fecha / hora</th>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Total</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {listaVentas.map((venta) => (
                  <tr key={venta.idVenta}>
                    <td><strong>{etiquetaComprobante(venta)}</strong></td>
                    <td>{fechaHora(venta.fechaEmision)}</td>
                    <td>{venta.cliente}</td>
                    <td>{venta.tipoDocumento}</td>
                    <td>{soles(venta.total)}</td>
                    <td>
                      <button
                        type="button"
                        className="tzBtn tzBtnPrimary tzBtnMini"
                        onClick={() => reimprimir(venta)}
                      >
                        <Printer size={15} /> Ver / Imprimir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {pestana === PESTANAS.NOTAS && (
        <>
          <div className="tzGrid2">
            <div className="tzCard">
              <h3 className="tzCardTitle"><FileCheck2 size={18} /> Notas de crédito</h3>
              <div className="tzStat"><span>Cantidad</span><strong>{listaNotas.length}</strong></div>
              <div className="tzStat"><span>Total acreditado</span><strong>{soles(totalAcreditado)}</strong></div>
            </div>
            <div className="tzCardDark">
              <h3 className="tzCardTitle"><History size={18} /> Alcance</h3>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.9rem' }}>
                {esCliente
                  ? 'Solo se muestran las notas de crédito de tus propias compras.'
                  : 'Documentos emitidos automáticamente al registrar una devolución y su nota de crédito.'}
              </p>
            </div>
          </div>

          <div className="tzCard">
            {cargando ? (
              <div className="tzEmpty">Consultando notas de crédito...</div>
            ) : listaNotas.length === 0 ? (
              <div className="tzEmpty">
                {filtro ? 'Ninguna nota coincide con el filtro.' : 'Aún no se han emitido notas de crédito.'}
              </div>
            ) : (
              <table className="tzTable">
                <thead>
                  <tr>
                    <th>Nota</th>
                    <th>Fecha</th>
                    <th>Comprobante original</th>
                    <th>Cliente</th>
                    <th>Motivo</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {listaNotas.map((nota) => (
                    <tr key={nota.idNotaCredito}>
                      <td><strong>{nota.numero}</strong></td>
                      <td>{fechaHora(nota.fechaEmision)}</td>
                      <td>{nota.numeroDocumentoVenta}</td>
                      <td>{nota.cliente}</td>
                      <td>{nota.motivo}</td>
                      <td>{soles(nota.total)}</td>
                      <td>
                        <span className={`tzPill ${nota.estado === 'ANULADA' ? 'tzPillBad' : 'tzPillOk'}`}>
                          {nota.estado || 'EMITIDA'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="tzBtn tzBtnPrimary tzBtnMini"
                          onClick={() => abrirNota(nota)}
                        >
                          <Printer size={15} /> Ver / Imprimir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {notaSel && (
        <NotaCreditoModal
          nota={notaSel}
          devolucion={devolucionSel}
          cargando={cargandoDevolucion}
          onClose={cerrarNota}
        />
      )}
      {ventaSel && <ComprobanteVentaModal venta={ventaSel} onClose={() => setVentaSel(null)} />}
    </section>
  );
}
