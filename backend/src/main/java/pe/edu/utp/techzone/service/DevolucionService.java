package pe.edu.utp.techzone.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.utp.techzone.dto.DevolucionDTO;
import pe.edu.utp.techzone.dto.DevolucionItemDTO;
import pe.edu.utp.techzone.dto.DevolucionItemRequest;
import pe.edu.utp.techzone.dto.RegistrarDevolucionRequest;
import pe.edu.utp.techzone.entity.Caja;
import pe.edu.utp.techzone.entity.DetalleVenta;
import pe.edu.utp.techzone.entity.Devolucion;
import pe.edu.utp.techzone.entity.DevolucionItem;
import pe.edu.utp.techzone.entity.EstadoCaja;
import pe.edu.utp.techzone.entity.EstadoDevolucion;
import pe.edu.utp.techzone.entity.MovimientoCaja;
import pe.edu.utp.techzone.entity.Producto;
import pe.edu.utp.techzone.entity.TipoMovimientoCaja;
import pe.edu.utp.techzone.entity.Usuario;
import pe.edu.utp.techzone.entity.Venta;
import pe.edu.utp.techzone.exception.BusinessException;
import pe.edu.utp.techzone.exception.ConflictException;
import pe.edu.utp.techzone.exception.NotFoundException;
import pe.edu.utp.techzone.repository.CajaRepository;
import pe.edu.utp.techzone.repository.DetalleVentaRepository;
import pe.edu.utp.techzone.repository.DevolucionItemRepository;
import pe.edu.utp.techzone.repository.DevolucionRepository;
import pe.edu.utp.techzone.repository.MovimientoCajaRepository;
import pe.edu.utp.techzone.repository.NotaCreditoRepository;
import pe.edu.utp.techzone.repository.UsuarioRepository;
import pe.edu.utp.techzone.repository.VentaRepository;
import pe.edu.utp.techzone.security.UsuarioAutenticado;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DevolucionService {

    private final DevolucionRepository devolucionRepository;
    private final DevolucionItemRepository devolucionItemRepository;
    private final VentaRepository ventaRepository;
    private final DetalleVentaRepository detalleVentaRepository;
    private final UsuarioRepository usuarioRepository;
    private final CajaRepository cajaRepository;
    private final MovimientoCajaRepository movimientoCajaRepository;
    private final NotaCreditoRepository notaCreditoRepository;
    private final ProductoService productoService;
    private final NotaCreditoService notaCreditoService;

    /**
     * Registra la devolucion completa replicando sp_registrar_devolucion:
     * valida contra el detalle de la venta, reingresa stock, emite la nota de
     * credito y registra el egreso en la caja activa si el pago fue en efectivo.
     */
    @Transactional
    public DevolucionDTO registrar(RegistrarDevolucionRequest request, UsuarioAutenticado autenticado) {
        Venta venta = ventaRepository.findById(request.getIdVenta())
                .orElseThrow(() -> new NotFoundException("Venta no encontrada"));

        Usuario usuario = usuarioRepository.findByUsuario(autenticado.usuario())
                .orElseThrow(() -> new NotFoundException(
                        "El usuario autenticado no es un empleado habilitado para devoluciones"));

        Map<Integer, DetalleVenta> detallesPorProducto = new LinkedHashMap<>();
        for (DetalleVenta detalle : detalleVentaRepository.findByVentaIdVenta(venta.getIdVenta())) {
            detallesPorProducto.put(detalle.getProducto().getIdProducto(), detalle);
        }

        Map<Integer, Integer> cantidades = agruparCantidades(request.getItems());

        Devolucion devolucion = Devolucion.builder()
                .venta(venta)
                .usuario(usuario)
                .motivo(request.getMotivo().trim())
                .monto(BigDecimal.ZERO)
                .fechaRegistro(LocalDateTime.now())
                .estado(EstadoDevolucion.REGISTRADA)
                .observaciones(recortar(request.getObservaciones()))
                .build();
        devolucionRepository.save(devolucion);

        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<Integer, Integer> entrada : cantidades.entrySet()) {
            Integer idProducto = entrada.getKey();
            Integer cantidad = entrada.getValue();

            DetalleVenta detalle = detallesPorProducto.get(idProducto);
            if (detalle == null) {
                throw new BusinessException(
                        "El producto " + idProducto + " no pertenece a la venta " + venta.getNumeroDocumento());
            }

            long yaDevuelto = devolucionItemRepository.sumCantidadDevuelta(
                    venta.getIdVenta(), idProducto, EstadoDevolucion.REGISTRADA);
            long disponible = detalle.getCantidad() - yaDevuelto;
            if (cantidad > disponible) {
                throw new ConflictException(
                        "Solo quedan " + disponible + " unidades disponibles para devolver del producto "
                                + detalle.getProducto().getNombre());
            }

            Producto producto = detalle.getProducto();
            productoService.reponerStock(producto, cantidad);

            BigDecimal subtotal = detalle.getPrecioUnitario().multiply(BigDecimal.valueOf(cantidad));
            DevolucionItem item = DevolucionItem.builder()
                    .devolucion(devolucion)
                    .producto(producto)
                    .cantidad(cantidad)
                    .precioUnitario(detalle.getPrecioUnitario())
                    .subtotal(subtotal)
                    .build();
            devolucionItemRepository.save(item);
            total = total.add(subtotal);
        }

        devolucion.setMonto(total);
        devolucionRepository.save(devolucion);

        notaCreditoService.emitir(venta, devolucion, total, devolucion.getMotivo());
        registrarEgresoEnCaja(usuario, venta, devolucion, total);

        return toDTO(devolucion);
    }

    @Transactional(readOnly = true)
    public List<DevolucionDTO> listar() {
        return devolucionRepository.findAllByOrderByFechaRegistroDesc()
                .stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<DevolucionDTO> porVenta(String idVenta) {
        if (!ventaRepository.existsById(idVenta)) {
            throw new NotFoundException("Venta no encontrada");
        }
        return devolucionRepository.findByVentaIdVentaOrderByFechaRegistroDesc(idVenta)
                .stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public DevolucionDTO buscar(Long id) {
        return toDTO(devolucionRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Devolucion no encontrada")));
    }

    private Map<Integer, Integer> agruparCantidades(List<DevolucionItemRequest> items) {
        Map<Integer, Integer> cantidades = new LinkedHashMap<>();
        if (items == null || items.isEmpty()) {
            throw new BusinessException("Debe indicar al menos un producto a devolver");
        }
        for (DevolucionItemRequest item : items) {
            cantidades.merge(item.getIdProducto(), item.getCantidad(), Integer::sum);
        }
        return cantidades;
    }

    /** Registra el egreso de caja solo cuando el pago original fue en efectivo. */
    private void registrarEgresoEnCaja(Usuario usuario, Venta venta, Devolucion devolucion, BigDecimal total) {
        boolean esEfectivo = venta.getMedioPago() != null
                && "EFECTIVO".equalsIgnoreCase(venta.getMedioPago().getDescripcion());
        if (!esEfectivo) {
            return;
        }

        cajaRepository.findFirstByUsuarioUsuarioAndEstadoOrderByFechaAperturaDesc(
                        usuario.getUsuario(), EstadoCaja.ABIERTA)
                .ifPresent(caja -> {
                    MovimientoCaja movimiento = MovimientoCaja.builder()
                            .caja(caja)
                            .tipo(TipoMovimientoCaja.EGRESO)
                            .monto(total)
                            .concepto("Devolucion " + venta.getNumeroDocumento())
                            .referencia(String.valueOf(devolucion.getIdDevolucion()))
                            .fecha(LocalDateTime.now())
                            .build();
                    movimientoCajaRepository.save(movimiento);
                });
    }

    public DevolucionDTO toDTO(Devolucion devolucion) {
        Venta venta = devolucion.getVenta();

        List<DevolucionItemDTO> items = devolucionItemRepository
                .findByDevolucionIdDevolucion(devolucion.getIdDevolucion())
                .stream()
                .map(item -> DevolucionItemDTO.builder()
                        .idProducto(item.getProducto().getIdProducto())
                        .producto(item.getProducto().getNombre())
                        .cantidad(item.getCantidad())
                        .precioUnitario(item.getPrecioUnitario())
                        .subtotal(item.getSubtotal())
                        .build())
                .toList();

        return DevolucionDTO.builder()
                .idDevolucion(devolucion.getIdDevolucion())
                .idVenta(venta.getIdVenta())
                .numeroDocumentoVenta(venta.getNumeroDocumento())
                .cliente(venta.getCliente().getNombre() + " " + venta.getCliente().getApellido())
                .motivo(devolucion.getMotivo())
                .monto(devolucion.getMonto())
                .fechaRegistro(devolucion.getFechaRegistro())
                .estado(devolucion.getEstado().name())
                .observaciones(devolucion.getObservaciones())
                .items(items)
                .notaCredito(notaCreditoRepository
                        .findFirstByDevolucionIdDevolucionOrderByFechaEmisionDesc(devolucion.getIdDevolucion())
                        .map(notaCreditoService::toDTO)
                        .orElse(null))
                .build();
    }

    private String recortar(String texto) {
        if (texto == null) {
            return null;
        }
        String limpio = texto.trim();
        return limpio.isEmpty() ? null : limpio;
    }
}
