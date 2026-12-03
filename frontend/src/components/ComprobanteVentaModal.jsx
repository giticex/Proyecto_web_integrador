import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Printer, X } from 'lucide-react';
import { formatoFecha, formatoHora, numeroALetras } from '../utils/format';
import { fechaHora, soles } from '../utils/caja';

const EMISOR = {
  nombre: 'TECHZONE',
  razonSocial: 'TECHZONE SOLUTIONS S.A.C.',
  ruc: '20100100100',
  direccion: 'CALLE LAS NORMAS 123, LIMA - PERÚ',
  telefono: '987 654 321',
  web: 'www.techzone.pe'
};

/**
 * Vista previa imprimible de una Boleta o Factura electronica.
 * Se monta en un portal sobre <body>; los estilos @media print de
 * styles.css ocultan el resto de la app y dejan solo este comprobante.
 */
export default function ComprobanteVentaModal({ venta, onClose }) {
  useEffect(() => {
    if (!venta) return undefined;

    function alPresionar(e) {
      if (e.key === 'Escape') onClose?.();
    }

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', alPresionar);

    return () => {
      window.removeEventListener('keydown', alPresionar);
      document.body.style.overflow = overflowPrevio;
    };
  }, [venta, onClose]);

  if (!venta) return null;

  const esFactura = (venta.tipoDocumento || '').toLowerCase().includes('factura');
  const tipoTitulo = esFactura ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA';
  const tipoCodigo = esFactura ? '01' : '03';

  const [serie, correlativo] = (venta.numeroDocumento || '').includes('-')
    ? venta.numeroDocumento.split('-')
    : ['—', venta.numeroDocumento || '—'];

  const total = Number(venta.total || 0);
  const opGravada = Number(venta.opGravada ?? total / 1.18);
  const igv = Number(venta.igv ?? total - opGravada);
  const igvPct = Number(venta.igvPorcentaje ?? 18);
  const items = venta.detalles || [];
  const vendedor = venta.vendedor || venta.usuario || 'Caja TechZone';
  const docCliente = venta.numeroDocumentoCliente || venta.docCliente || '—';

  const modal = (
    <div
      className="tzDocModal"
      role="dialog"
      aria-modal="true"
      aria-label={`${tipoTitulo} ${venta.numeroDocumento}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="tzDocCard">
        <button type="button" className="tzNotaCerrar no-print" onClick={onClose} aria-label="Cerrar">
          <X size={20} />
        </button>

        <header className="tzDocHead">
          <div className="tzDocEmisor">
            <img src="/logo.png" alt="TechZone" className="tzDocLogo" />
            <div>
              <strong>{EMISOR.nombre}</strong>
              <span>{EMISOR.razonSocial}</span>
              <small>{EMISOR.direccion}</small>
              <small>Telf. {EMISOR.telefono} · {EMISOR.web}</small>
            </div>
          </div>

          <div className="tzDocCaja">
            <span className="tzDocRuc">R.U.C. {EMISOR.ruc}</span>
            <span className="tzDocTipo"><FileText size={15} /> {tipoTitulo}</span>
            <strong className="tzDocNumero">N° {serie} - {correlativo}</strong>
            <small>Código SUNAT: {tipoCodigo}</small>
          </div>
        </header>

        <div className="tzDocDatos">
          <div><span>Cliente</span><strong>{venta.cliente || '—'}</strong></div>
          <div><span>{esFactura ? 'RUC' : 'DNI'}</span><strong>{docCliente}</strong></div>
          <div><span>Fecha de emisión</span><strong>{fechaHora(venta.fechaEmision)}</strong></div>
          <div><span>Medio de pago</span><strong>{venta.medioPago || '—'}</strong></div>
          <div><span>Vendedor</span><strong>{vendedor}</strong></div>
          <div><span>Moneda</span><strong>SOLES (PEN)</strong></div>
        </div>

        <table className="tzTable tzDocTabla">
          <thead>
            <tr>
              <th>Cant.</th>
              <th>U.M.</th>
              <th>Descripción</th>
              <th>P. Unit.</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#64748b' }}>
                  Sin detalle de productos registrado.
                </td>
              </tr>
            ) : (
              items.map((item, i) => (
                <tr key={`${item.idProducto}-${i}`}>
                  <td>{item.cantidad}</td>
                  <td>NIU</td>
                  <td>{item.producto}</td>
                  <td className="tzDocNum">{soles(item.precioUnitario)}</td>
                  <td className="tzDocNum">{soles(item.subtotal)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="tzDocPie">
          <div className="tzDocLetras">
            <span>SON</span>
            <strong>{numeroALetras(total)}</strong>
            <small>Emitido el {formatoFecha(venta.fechaEmision)} a las {formatoHora(venta.fechaEmision)}</small>
          </div>

          <div className="tzDocTotales">
            <div><span>Op. Gravada</span><strong>{soles(opGravada)}</strong></div>
            <div><span>IGV ({igvPct}%)</span><strong>{soles(igv)}</strong></div>
            <div className="tzDocTotal"><span>IMPORTE TOTAL</span><strong>{soles(total)}</strong></div>
          </div>
        </div>

        <p className="tzNotaHint">
          <FileText size={14} /> Representación impresa del comprobante electrónico registrado en TechZone.
        </p>

        <div className="tzBtnRow no-print">
          <button type="button" className="tzBtn tzBtnPrimary" onClick={() => window.print()}>
            <Printer size={18} /> Imprimir / Guardar PDF
          </button>
          <button type="button" className="tzBtn tzBtnGhost" onClick={onClose}>
            <X size={18} /> Cerrar
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
