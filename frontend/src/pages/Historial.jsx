import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, FileCheck2, ReceiptText, RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devolucionService, notaCreditoService, ventaService } from '../services/api';
import { formatoFecha, formatoMoneda } from '../utils/format';
import { fechaHora, mensajeErrorCaja, soles } from '../utils/caja';
import Alerta from '../components/Alerta';
import NotaCreditoModal from '../components/NotaCreditoModal';
import ComprobanteVentaModal from '../components/ComprobanteVentaModal';

/**
 * Historial de compras del CLIENTE (y vista del ADMIN).
 * Incluye la pestana "Mis notas de credito" que consume
 * GET /api/notas-credito/mias para clientes y /api/notas-credito para ADMIN.
 */
export default function Historial() {
  const { cliente, esAdmin } = useApp();

  const [pestana, setPestana] = useState('compras');
  const [ventas, setVentas] = useState([]);
  const [notas, setNotas] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [notaSel, setNotaSel] = useState(null);
  const [devolucionSel, setDevolucionSel] = useState(null);
  const [cargandoDevolucion, setCargandoDevolucion] = useState(false);
  const [ventaSel, setVentaSel] = useState(null);

  const cargarHistorial = useCallback(async () => {
    setMensaje('');

    if (!cliente && !esAdmin) {
      setCargando(false);
      setMensaje('Debes iniciar sesión para ver el historial.');
      return;
    }

    setCargando(true);
    try {
      const [dataVentas, dataNotas] = await Promise.all([
        esAdmin ? ventaService.listar() : ventaService.historialCliente(cliente.id),
        esAdmin ? notaCreditoService.listar() : notaCreditoService.mias()
      ]);
      setVentas(dataVentas || []);
      setNotas(dataNotas || []);
    } catch (error) {
      setMensaje(mensajeErrorCaja(error));
    } finally {
      setCargando(false);
    }
  }, [cliente, esAdmin]);

  useEffect(() => {
    cargarHistorial();
  }, [cargarHistorial]);

  const filtradas = useMemo(() => {
    return ventas.filter((venta) => {
      const texto = `${venta.idVenta} ${venta.numeroDocumento || ''} ${venta.cliente} ${venta.tipoDocumento} ${venta.medioPago}`.toLowerCase();
      const fecha = venta.fechaEmision ? new Date(venta.fechaEmision) : null;
      const coincideTexto = texto.includes(busqueda.toLowerCase());
      const coincideDesde = !desde || (fecha && fecha >= new Date(`${desde}T00:00:00`));
      const coincideHasta = !hasta || (fecha && fecha <= new Date(`${hasta}T23:59:59`));
      return coincideTexto && coincideDesde && coincideHasta;
    });
  }, [ventas, busqueda, desde, hasta]);

  const notasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return notas.filter((nota) => {
      const fecha = nota.fechaEmision ? new Date(nota.fechaEmision) : null;
      const texto = `${nota.numero} ${nota.numeroDocumentoVenta} ${nota.cliente} ${nota.motivo}`.toLowerCase();
      const coincideTexto = !q || texto.includes(q);
      const coincideDesde = !desde || (fecha && fecha >= new Date(`${desde}T00:00:00`));
      const coincideHasta = !hasta || (fecha && fecha <= new Date(`${hasta}T23:59:59`));
      return coincideTexto && coincideDesde && coincideHasta;
    });
  }, [notas, busqueda, desde, hasta]);

  const resumen = useMemo(() => {
    const clientesUnicos = new Set(filtradas.map((venta) => venta.cliente));
    const total = filtradas.reduce((suma, venta) => suma + Number(venta.total || 0), 0);
    const productos = filtradas.flatMap((venta) => venta.detalles || []);
    const masVendido = productos.reduce((acc, item) => {
      acc[item.producto] = (acc[item.producto] || 0) + Number(item.cantidad || 0);
      return acc;
    }, {});
    const productoTop = Object.entries(masVendido).sort((a, b) => b[1] - a[1])[0];

    return {
      ventas: filtradas.length,
      clientes: clientesUnicos.size,
      total,
      productoTop: productoTop ? `${productoTop[0]} (${productoTop[1]})` : 'Sin datos',
      acreditado: notasFiltradas.reduce((suma, n) => suma + Number(n.total || 0), 0)
    };
  }, [filtradas, notasFiltradas]);

  function verDetalle(venta) {
    setVentaSel(venta);
  }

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
    <section>
      <div className="pageHeader modernoHeader">
        <div>
          <span className="miniTag">{esAdmin ? 'Historial administrativo' : 'Mis compras'}</span>
          <h2>{esAdmin ? 'Historial de compras' : 'Mi historial y notas de crédito'}</h2>
          <p>
            {esAdmin
              ? 'Filtra por cliente, comprobante, fecha o medio de pago.'
              : 'Consulta tus comprobantes y las notas de crédito de tus devoluciones.'}
          </p>
        </div>
      </div>

      <Alerta tipo="error" mensaje={mensaje} />

      <div className="tzTabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'compras'}
          className={`tzTab ${pestana === 'compras' ? 'activo' : ''}`}
          onClick={() => setPestana('compras')}
        >
          <ReceiptText size={16} /> {esAdmin ? 'Comprobantes' : 'Mis compras'}
          <span className="tzTabBadge">{filtradas.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'notas'}
          className={`tzTab ${pestana === 'notas' ? 'activo' : ''}`}
          onClick={() => setPestana('notas')}
        >
          <FileCheck2 size={16} /> Mis notas de crédito
          <span className="tzTabBadge">{notasFiltradas.length}</span>
        </button>
      </div>

      <div className={`resumenHistorial ${esAdmin ? 'resumenAdmin' : 'resumenCliente'}`}>
        {esAdmin ? (
          <>
            <article><span>Ventas</span><strong>{resumen.ventas}</strong></article>
            <article><span>Clientes que compraron</span><strong>{resumen.clientes}</strong></article>
            <article><span>Total filtrado</span><strong>{formatoMoneda(resumen.total)}</strong></article>
            <article><span>Acreditado en notas</span><strong>{formatoMoneda(resumen.acreditado)}</strong></article>
          </>
        ) : (
          <>
            <article><span>Compras realizadas</span><strong>{resumen.ventas}</strong></article>
            <article><span>Total gastado</span><strong>{formatoMoneda(resumen.total)}</strong></article>
            <article>
              <span>Acreditado en notas de crédito</span>
              <strong>{formatoMoneda(resumen.acreditado)}</strong>
            </article>
          </>
        )}
      </div>

      <div className="filtros filtrosAvanzados filtrosUnificados">
        <div className="inputIcono">
          <Search size={18} />
          <input
            placeholder={
              pestana === 'notas'
                ? 'Buscar por nota, comprobante o motivo...'
                : 'Buscar por comprobante o medio de pago...'
            }
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} aria-label="Desde" />
        <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta" />
        <div className="filtrosAcciones">
          <button type="button" className="btnSecundario" onClick={cargarHistorial} disabled={cargando}>
            <RefreshCw size={16} /> {cargando ? 'Cargando...' : 'Actualizar'}
          </button>
          <button
            type="button"
            className="btnSecundario"
            onClick={() => { setBusqueda(''); setDesde(''); setHasta(''); }}
          >
            <SlidersHorizontal size={16} /> Limpiar
          </button>
        </div>
      </div>

      {pestana === 'compras' && (
        cargando ? (
          <div className="panelVacio">Cargando historial...</div>
        ) : filtradas.length === 0 ? (
          <div className="panelVacio">No hay compras con esos filtros.</div>
        ) : (
          <div className="tablaCard">
            <table>
              <thead>
                <tr>
                  <th>Comprobante</th>
                  {esAdmin && <th>Cliente</th>}
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Medio pago</th>
                  <th>Total</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((venta) => (
                  <tr key={venta.idVenta}>
                    <td><strong>{venta.numeroDocumento || venta.idVenta}</strong></td>
                    {esAdmin && <td>{venta.cliente}</td>}
                    <td>{formatoFecha(venta.fechaEmision)}</td>
                    <td>{venta.tipoDocumento}</td>
                    <td>{venta.medioPago}</td>
                    <td>{formatoMoneda(venta.total)}</td>
                    <td>
                      <button type="button" onClick={() => verDetalle(venta)}>
                        <Eye size={14} /> Ver / Imprimir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {pestana === 'notas' && (
        cargando ? (
          <div className="panelVacio">Cargando notas de crédito...</div>
        ) : notasFiltradas.length === 0 ? (
          <div className="panelVacio">
            {notas.length === 0
              ? 'Aún no tienes notas de crédito emitidas.'
              : 'Ninguna nota coincide con el filtro.'}
          </div>
        ) : (
          <div className="tablaCard">
            <table>
              <thead>
                <tr>
                  <th>Nota de crédito</th>
                  <th>Comprobante original</th>
                  <th>Fecha</th>
                  <th>Motivo</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {notasFiltradas.map((nota) => (
                  <tr key={nota.idNotaCredito}>
                    <td><strong>{nota.numero}</strong></td>
                    <td>{nota.numeroDocumentoVenta}</td>
                    <td>{fechaHora(nota.fechaEmision)}</td>
                    <td>{nota.motivo}</td>
                    <td>{soles(nota.total)}</td>
                    <td>
                      <span className={`tzPill ${nota.estado === 'ANULADA' ? 'tzPillBad' : 'tzPillOk'}`}>
                        {nota.estado || 'EMITIDA'}
                      </span>
                    </td>
                    <td>
                      <button type="button" onClick={() => abrirNota(nota)}>
                        <Eye size={14} /> Ver / Imprimir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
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
