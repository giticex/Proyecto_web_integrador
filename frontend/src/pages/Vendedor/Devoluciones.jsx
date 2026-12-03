import { useEffect, useState } from 'react';
import { Check, FileWarning, Loader2, Printer, RotateCcw, Search, X } from 'lucide-react';
import { devolucionService, notaCreditoService, ventaService } from '../../services/api';
import { fechaHora, mensajeErrorCaja, soles } from '../../utils/caja';
import NotaCreditoModal from '../../components/NotaCreditoModal';

const normalizarComprobante = (valor) =>
  String(valor || '')
    .replace(/\s+/g, '')
    .toUpperCase();

const etiquetaComprobante = (venta) =>
  venta?.numeroDocumento || venta?.numeroComprobante || venta?.idVenta || '—';

// Búsqueda flexible: comprobante completo/incluido, ID de venta o documento del cliente.
const buscarVenta = (listaVentas, criterio) => {
  if (!criterio.trim()) return null;
  const busquedaLimpia = criterio.replace(/\s+/g, '').toUpperCase();
  const soloDigitos = criterio.replace(/\D/g, '');

  return (
    (listaVentas || []).find((v) => {
      const compOficial = normalizarComprobante(v.numeroDocumento);
      const docCliente = String(v.numeroDocumentoCliente || '').replace(/\s+/g, '');
      const idStr = String(v.idVenta || '');

      if (compOficial && compOficial === busquedaLimpia) return true;
      if (compOficial && compOficial.includes(busquedaLimpia)) return true;
      if (idStr.toUpperCase() === busquedaLimpia) return true;
      if (soloDigitos && (idStr === soloDigitos || docCliente === soloDigitos)) return true;

      return false;
    }) || null
  );
};

const MOTIVOS = [
  'Producto defectuoso',
  'Producto equivocado',
  'Error de cobro',
  'Cliente arrepentido',
  'Otro'
];

export default function Devoluciones() {
  const [termino, setTermino] = useState('');
  const [ventas, setVentas] = useState(null);
  const [ventaSel, setVentaSel] = useState(null);
  const [seleccion, setSeleccion] = useState([]);
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [observaciones, setObservaciones] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [devolucion, setDevolucion] = useState(null);
  const [devolucionesPrevias, setDevolucionesPrevias] = useState([]);
  const [notaVisible, setNotaVisible] = useState(false);

  useEffect(() => {
    ventaService
      .listar()
      .then(setVentas)
      .catch((err) => setError(mensajeErrorCaja(err)));
  }, []);

  async function buscar(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    setVentaSel(null);
    setDevolucion(null);
    setNotaVisible(false);
    if (!termino.trim()) {
      setError('Ingresa un número de comprobante (ej. B001-00000045) para buscar.');
      return;
    }
    try {
      const data = ventas || (await ventaService.listar());
      setVentas(data);
      const encontrado = buscarVenta(data, termino);
      if (!encontrado) {
        setError(`No se encontró ningún comprobante con "${termino}". Prueba con uno de los disponibles.`);
        return;
      }
      await seleccionarVenta(encontrado);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    }
  }

  async function seleccionarVenta(venta) {
    setVentaSel(venta);
    setDevolucion(null);
    setNotaVisible(false);
    setError('');
    setMensaje('');
    setSeleccion(
      (venta.detalles || []).map(() => ({ checked: false, cantidad: 1 }))
    );
    try {
      const previas = await devolucionService.porVenta(venta.idVenta);
      setDevolucionesPrevias(previas || []);
    } catch {
      setDevolucionesPrevias([]);
    }
  }

  function alternar(indice) {
    setSeleccion((prev) =>
      prev.map((item, i) => (i === indice ? { ...item, checked: !item.checked } : item))
    );
    setError('');
  }

  function cambiarCantidad(indice, valor) {
    const detalle = ventaSel.detalles[indice];
    const num = Math.max(1, Math.min(detalle.cantidad, parseInt(valor, 10) || 1));
    setSeleccion((prev) => prev.map((item, i) => (i === indice ? { ...item, cantidad: num } : item)));
  }

  const yaDevuelto = (idProducto) =>
    devolucionesPrevias
      .flatMap((d) => d.items || [])
      .filter((item) => item.idProducto === idProducto)
      .reduce((acc, item) => acc + Number(item.cantidad || 0), 0);

  const totalReembolso = ventaSel
    ? ventaSel.detalles.reduce(
        (acc, detalle, i) =>
          seleccion[i]?.checked ? acc + Number(detalle.precioUnitario) * seleccion[i].cantidad : acc,
        0
      )
    : 0;

  async function registrarDevolucion() {
    setError('');
    setMensaje('');

    const items = ventaSel.detalles
      .map((detalle, i) => ({ detalle, sel: seleccion[i] }))
      .filter(({ sel }) => sel?.checked)
      .map(({ detalle, sel }) => ({ idProducto: detalle.idProducto, cantidad: sel.cantidad }));

    if (items.length === 0) {
      setError('Selecciona al menos un ítem para devolver.');
      return;
    }
    if (!motivo) {
      setError('Selecciona el motivo de la devolución.');
      return;
    }

    setEnviando(true);
    try {
      const registrada = await devolucionService.registrar({
        idVenta: ventaSel.idVenta,
        motivo,
        observaciones: observaciones.trim() || null,
        items
      });

      // El backend ya emite la nota; si el DTO no la incluyera, se consulta
      // por venta para garantizar el comprobante en pantalla.
      let conNota = registrada;
      if (!registrada.notaCredito) {
        try {
          const notas = await notaCreditoService.porVenta(ventaSel.idVenta);
          if (notas?.length) {
            conNota = { ...registrada, notaCredito: notas[0] };
          }
        } catch {
          // Sin nota recuperable: se mantiene el mensaje de exito sin modal.
        }
      }

      setDevolucion(conNota);
      setDevolucionesPrevias((prev) => [conNota, ...prev]);
      setMensaje('Devolución registrada. La nota de crédito se generó correctamente.');
      if (conNota.notaCredito) setNotaVisible(true);
    } catch (err) {
      setError(mensajeErrorCaja(err));
    } finally {
      setEnviando(false);
    }
  }

  function nuevaBusqueda() {
    setDevolucion(null);
    setNotaVisible(false);
    setVentaSel(null);
    setTermino('');
    setObservaciones('');
    setSeleccion([]);
    setMensaje('');
    setError('');
  }

  return (
    <section className="tzView">
      <div className="tzHero">
        <div>
          <span className="tzHeroTag">Post-venta</span>
          <h2>Devoluciones y Anulaciones</h2>
          <p>Busca un comprobante, selecciona los ítems y registra la devolución en el sistema.</p>
        </div>
        <RotateCcw size={42} />
      </div>

      <form className="tzSearchBar" onSubmit={buscar}>
        <Search size={20} />
        <input
          value={termino}
          onChange={(e) => setTermino(e.target.value)}
          placeholder="Buscar por comprobante (ej. B001-00000045 o F001-00000012)..."
        />
        <button type="submit" className="tzBtn tzBtnPrimary">
          Buscar
        </button>
      </form>

      {error && <div className="tzCard tzError">{error}</div>}
      {mensaje && <div className="tzCard" style={{ borderLeft: '4px solid #16a34a' }}>{mensaje}</div>}

      {!ventaSel && !devolucion && ventas && ventas.length > 0 && (
        <div className="tzCard">
          <h3 className="tzCardTitle">
            <FileWarning size={18} /> Comprobantes disponibles
          </h3>
          <div className="tzSugerencias">
            {ventas.slice(0, 10).map((v) => (
              <button
                key={v.idVenta}
                type="button"
                className="tzSugerencia"
                onClick={() => {
                  setTermino(etiquetaComprobante(v));
                  seleccionarVenta(v);
                }}
              >
                <strong>{etiquetaComprobante(v)}</strong>
                <span>
                  {v.cliente} · {v.tipoDocumento} · {soles(v.total)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {ventaSel && !devolucion && (
        <>
          <div className="tzCard tzVentaHead">
            <div>
              <span className="tzHeroTag">Comprobante</span>
              <h3>{etiquetaComprobante(ventaSel)}</h3>
              <p>
                {ventaSel.tipoDocumento} · {ventaSel.cliente} · {ventaSel.medioPago} ·{' '}
                {fechaHora(ventaSel.fechaEmision)}
              </p>
            </div>
            <div className="tzVentaHeadTotal">
              <span>Total de la venta</span>
              <strong>{soles(ventaSel.total)}</strong>
            </div>
          </div>

          <div className="tzCard">
            <table className="tzTable">
              <thead>
                <tr>
                  <th></th>
                  <th>Producto</th>
                  <th>Cant. comprada</th>
                  <th>Ya devuelto</th>
                  <th>P. Unit</th>
                  <th>Cant. a devolver</th>
                </tr>
              </thead>
              <tbody>
                {ventaSel.detalles.map((detalle, i) => {
                  const devueltas = yaDevuelto(detalle.idProducto);
                  return (
                    <tr key={`${detalle.idProducto}-${i}`} className={seleccion[i]?.checked ? 'tzFilaActiva' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          className="tzCheck"
                          checked={seleccion[i]?.checked || false}
                          disabled={devueltas >= detalle.cantidad || enviando}
                          onChange={() => alternar(i)}
                        />
                      </td>
                      <td>{detalle.producto}</td>
                      <td>{detalle.cantidad}</td>
                      <td>{devueltas}</td>
                      <td>{soles(detalle.precioUnitario)}</td>
                      <td>
                        <input
                          type="number"
                          className="tzCantidad"
                          min="1"
                          max={Math.max(1, detalle.cantidad - devueltas)}
                          value={seleccion[i]?.cantidad || 1}
                          disabled={!seleccion[i]?.checked || enviando}
                          onChange={(e) => cambiarCantidad(i, e.target.value)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="tzCard">
            <div className="tzGrid2">
              <div className="tzField">
                <label>Motivo de la devolución</label>
                <select value={motivo} onChange={(e) => setMotivo(e.target.value)} disabled={enviando}>
                  {MOTIVOS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="tzField">
                <label>Observaciones</label>
                <input
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Detalle adicional (opcional)"
                  maxLength={255}
                  disabled={enviando}
                />
              </div>
            </div>
          </div>

          <div className="tzDevolucionFooter">
            <div className="tzDevolucionTotal">
              <span>Total a reembolsar</span>
              <strong>{soles(totalReembolso)}</strong>
            </div>
            <button
              type="button"
              className="tzBtn tzBtnGreen"
              onClick={registrarDevolucion}
              disabled={enviando}
            >
              {enviando ? <Loader2 size={18} className="spin" /> : <FileWarning size={18} />}
              {enviando ? ' REGISTRANDO...' : ' REGISTRAR DEVOLUCIÓN / NOTA DE CRÉDITO'}
            </button>
          </div>
        </>
      )}

      {devolucion && (
        <div className="tzCard tzReporteZ">
          <div className="tzReporteZHead">
            <strong>NOTA DE CRÉDITO {devolucion.notaCredito?.numero || '—'}</strong>
            <span>{fechaHora(devolucion.fechaRegistro)}</span>
          </div>
          <div className="tzStat"><span>Devolución</span><strong>#{devolucion.idDevolucion}</strong></div>
          <div className="tzStat"><span>Comprobante original</span><strong>{devolucion.numeroDocumentoVenta}</strong></div>
          <div className="tzStat"><span>Cliente</span><strong>{devolucion.cliente}</strong></div>
          <div className="tzStat"><span>Motivo</span><strong>{devolucion.motivo}</strong></div>
          {devolucion.items?.map((item) => (
            <div className="tzStat" key={`${item.idProducto}-${item.cantidad}`}>
              <span>{item.cantidad}x {item.producto}</span>
              <strong>{soles(item.subtotal)}</strong>
            </div>
          ))}
          <div className="tzDiferencia tzDifOk">
            <span>TOTAL REEMBOLSADO</span>
            <strong>{soles(devolucion.monto)}</strong>
          </div>
          <div className="tzBtnRow">
            <button
              type="button"
              className="tzBtn tzBtnPrimary"
              onClick={() => setNotaVisible(true)}
            >
              <Printer size={18} /> Ver / Imprimir Nota de Crédito
            </button>
            <button type="button" className="tzBtn tzBtnGhost" onClick={nuevaBusqueda}>
              <X size={18} /> Nueva búsqueda
            </button>
          </div>
          <p className="tzNotaHint">
            <Check size={14} /> Devolución persistida en MySQL: stock reingresado, egreso de caja
            registrado (si fue efectivo) y nota de crédito emitida.
          </p>
        </div>
      )}

      {notaVisible && devolucion?.notaCredito && (
        <NotaCreditoModal
          nota={devolucion.notaCredito}
          devolucion={devolucion}
          onClose={() => setNotaVisible(false)}
        />
      )}
    </section>
  );
}
