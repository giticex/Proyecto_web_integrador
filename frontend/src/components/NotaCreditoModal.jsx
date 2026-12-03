import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileCheck2, Printer, X } from 'lucide-react';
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
 * Vista previa / modal imprimible de una Nota de Credito.
 *
 * Acepta el DTO de /api/notas-credito (numero, cliente, total, motivo...) y,
 * opcionalmente, la devolucion asociada para listar los items reembolsados.
 * Se renderiza en un portal sobre <body> para que la impresion muestre solo
 * el comprobante (ver @media print en styles.css).
 */
export default function NotaCreditoModal({ nota, devolucion, cargando = false, onClose }) {
  useEffect(() => {
    if (!nota) return undefined;

    function alPresionar(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    }

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // capture: se captura el Escape aunque algun input tenga el foco.
    window.addEventListener('keydown', alPresionar, true);

    return () => {
      window.removeEventListener('keydown', alPresionar, true);
      document.body.style.overflow = overflowPrevio;
    };
  }, [nota, onClose]);

  if (!nota) return null;

  const items = devolucion?.items || [];
  const numero = nota.numero || `${nota.serie || ''}-${nota.correlativo ?? ''}`;
  const comprobanteVenta = nota.numeroDocumentoVenta || devolucion?.numeroDocumentoVenta || '—';
  const cliente = nota.cliente || devolucion?.cliente || '—';
  const motivo = nota.motivo || devolucion?.motivo || '—';
  const total = Number(nota.total ?? devolucion?.monto ?? 0);
  const fecha = nota.fechaEmision || devolucion?.fechaRegistro;

  // El total de la nota incluye IGV: se desagrega para mostrarlo como SUNAT.
  const opGravada = total / 1.18;
  const igv = total - opGravada;

  const modal = (
    <div
      className="tzNotaModal"
      role="dialog"
      aria-modal="true"
      aria-label={`Nota de credito ${numero}`}
      onClick={(e) => {
        // Solo cierra si el clic ocurre realmente sobre el backdrop.
        if (e.target === e.currentTarget) {
          e.stopPropagation();
          onClose?.();
        }
      }}
    >
      <div className="tzNotaCard" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="tzNotaCerrar no-print"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClose?.();
          }}
          aria-label="Cerrar"
        >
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
            <span className="tzDocTipo"><FileCheck2 size={15} /> NOTA DE CRÉDITO</span>
            <strong className="tzDocNumero">N° {numero}</strong>
            <small>Código SUNAT: 07</small>
          </div>
        </header>

        <div className="tzDocDatos">
          <div><span>Cliente</span><strong>{cliente}</strong></div>
          <div><span>Documento que modifica</span><strong>{comprobanteVenta}</strong></div>
          <div><span>Fecha de emisión</span><strong>{fechaHora(fecha)}</strong></div>
          <div><span>Motivo / sustento</span><strong>{motivo}</strong></div>
          {devolucion?.idDevolucion && (
            <div><span>Devolución</span><strong>#{devolucion.idDevolucion}</strong></div>
          )}
          <div>
            <span>Estado</span>
            <strong>
              <span className={`tzPill ${nota.estado === 'ANULADA' ? 'tzPillBad' : 'tzPillOk'}`}>
                {nota.estado || 'EMITIDA'}
              </span>
            </strong>
          </div>
        </div>

        {cargando ? (
          <div className="tzEmpty">Cargando el detalle de los ítems acreditados...</div>
        ) : items.length > 0 ? (
          <table className="tzTable tzDocTabla tzNotaTabla">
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
              {items.map((item, i) => (
                <tr key={`${item.idProducto}-${i}`}>
                  <td>{item.cantidad}</td>
                  <td>NIU</td>
                  <td>{item.producto}</td>
                  <td className="tzDocNum">{soles(item.precioUnitario)}</td>
                  <td className="tzDocNum">{soles(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="tzEmpty">Sin detalle de ítems disponible para esta nota.</div>
        )}

        <div className="tzDocPie">
          <div className="tzDocLetras">
            <span>OBSERVACIONES</span>
            <strong>{devolucion?.observaciones || 'Devolución registrada en el sistema TechZone.'}</strong>
          </div>

          <div className="tzDocTotales">
            <div><span>Op. Gravada</span><strong>{soles(opGravada)}</strong></div>
            <div><span>IGV (18%)</span><strong>{soles(igv)}</strong></div>
            <div className="tzDocTotal"><span>TOTAL ACREDITADO</span><strong>{soles(total)}</strong></div>
          </div>
        </div>

        <p className="tzNotaHint">
          <FileCheck2 size={14} /> Documento registrado en la base de datos. El stock fue
          reingresado y, si la venta fue en efectivo, el egreso quedó en la caja del turno.
        </p>

        <div className="tzBtnRow no-print">
          <button type="button" className="tzBtn tzBtnPrimary" onClick={() => window.print()}>
            <Printer size={18} /> Imprimir / Guardar PDF
          </button>
          <button
            type="button"
            className="tzBtn tzBtnGhost"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose?.();
            }}
          >
            <X size={18} /> Cerrar
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
