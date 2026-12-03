package pe.edu.utp.techzone.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.utp.techzone.dto.NotaCreditoDTO;
import pe.edu.utp.techzone.entity.Devolucion;
import pe.edu.utp.techzone.entity.EstadoNotaCredito;
import pe.edu.utp.techzone.entity.NotaCredito;
import pe.edu.utp.techzone.entity.Venta;
import pe.edu.utp.techzone.exception.NotFoundException;
import pe.edu.utp.techzone.repository.NotaCreditoRepository;
import pe.edu.utp.techzone.security.UsuarioAutenticado;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotaCreditoService {

    private final NotaCreditoRepository notaCreditoRepository;

    /** Emite la nota de credito SUNAT asociada a una devolucion. */
    @Transactional
    public NotaCreditoDTO emitir(Venta venta, Devolucion devolucion, BigDecimal total, String motivo) {
        String serie = serieDe(venta.getNumeroDocumento());
        int correlativo = notaCreditoRepository.findTopBySerieOrderByCorrelativoDesc(serie)
                .map(nota -> nota.getCorrelativo() + 1)
                .orElse(1);

        NotaCredito nota = NotaCredito.builder()
                .serie(serie)
                .correlativo(correlativo)
                .numero(serie + "-" + String.format("%08d", correlativo))
                .venta(venta)
                .devolucion(devolucion)
                .total(total)
                .motivo(motivo)
                .fechaEmision(LocalDateTime.now())
                .estado(EstadoNotaCredito.EMITIDA)
                .build();

        return toDTO(notaCreditoRepository.save(nota));
    }

    /**
     * Listado de auditoria. ADMIN / SUPER_ADMIN ven todo el historial; el
     * VENDEDOR solo ve las notas de las ventas que el mismo atendio o, si no
     * tiene ventas propias, las emitidas durante el dia actual.
     */
    @Transactional(readOnly = true)
    public List<NotaCreditoDTO> listar(UsuarioAutenticado usuario) {
        if (usuario == null || !"VENDEDOR".equals(usuario.rol())) {
            return listar();
        }

        List<NotaCredito> propias =
                notaCreditoRepository.findByVentaPersonaUsuarioOrderByFechaEmisionDesc(usuario.usuario());
        if (!propias.isEmpty()) {
            return propias.stream().map(this::toDTO).toList();
        }

        LocalDateTime inicioDia = LocalDateTime.now().toLocalDate().atStartOfDay();
        return notaCreditoRepository
                .findByFechaEmisionBetweenOrderByFechaEmisionDesc(inicioDia, inicioDia.plusDays(1))
                .stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<NotaCreditoDTO> listar() {
        return notaCreditoRepository.findAllByOrderByFechaEmisionDesc()
                .stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<NotaCreditoDTO> porCliente(String idCliente) {
        return notaCreditoRepository.findByVentaClienteIdClienteOrderByFechaEmisionDesc(idCliente)
                .stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<NotaCreditoDTO> porVenta(String idVenta) {
        return notaCreditoRepository.findByVentaIdVentaOrderByFechaEmisionDesc(idVenta)
                .stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public NotaCreditoDTO buscar(Long id, UsuarioAutenticado usuario) {
        NotaCredito nota = notaCreditoRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Nota de credito no encontrada"));

        if ("CLIENTE".equals(usuario.rol())
                && !nota.getVenta().getCliente().getIdCliente().equals(usuario.usuario())) {
            throw new AccessDeniedException("Un cliente solo puede consultar sus propias notas de credito");
        }
        return toDTO(nota);
    }

    public NotaCreditoDTO toDTO(NotaCredito nota) {
        Venta venta = nota.getVenta();
        return NotaCreditoDTO.builder()
                .idNotaCredito(nota.getIdNotaCredito())
                .serie(nota.getSerie())
                .correlativo(nota.getCorrelativo())
                .numero(nota.getNumero())
                .idVenta(venta.getIdVenta())
                .numeroDocumentoVenta(venta.getNumeroDocumento())
                .cliente(venta.getCliente().getNombre() + " " + venta.getCliente().getApellido())
                .total(nota.getTotal())
                .motivo(nota.getMotivo())
                .fechaEmision(nota.getFechaEmision())
                .estado(nota.getEstado().name())
                .build();
    }

    private String serieDe(String numeroDocumento) {
        if (numeroDocumento == null || numeroDocumento.isBlank()) {
            return "B001";
        }
        int guion = numeroDocumento.indexOf('-');
        String serie = guion > 0 ? numeroDocumento.substring(0, guion) : numeroDocumento;
        return serie.length() > 4 ? serie.substring(0, 4) : serie;
    }
}
