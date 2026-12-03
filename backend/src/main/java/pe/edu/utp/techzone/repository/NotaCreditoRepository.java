package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.edu.utp.techzone.entity.NotaCredito;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface NotaCreditoRepository extends JpaRepository<NotaCredito, Long> {

    List<NotaCredito> findAllByOrderByFechaEmisionDesc();

    List<NotaCredito> findByVentaClienteIdClienteOrderByFechaEmisionDesc(String idCliente);

    List<NotaCredito> findByVentaIdVentaOrderByFechaEmisionDesc(String idVenta);

    /** Notas emitidas por devoluciones de ventas atendidas por un vendedor. */
    List<NotaCredito> findByVentaPersonaUsuarioOrderByFechaEmisionDesc(String usuario);

    /** Notas emitidas dentro del rango indicado (turno/dia). */
    List<NotaCredito> findByFechaEmisionBetweenOrderByFechaEmisionDesc(LocalDateTime desde,
                                                                       LocalDateTime hasta);

    Optional<NotaCredito> findTopBySerieOrderByCorrelativoDesc(String serie);

    Optional<NotaCredito> findFirstByDevolucionIdDevolucionOrderByFechaEmisionDesc(Long idDevolucion);
}
