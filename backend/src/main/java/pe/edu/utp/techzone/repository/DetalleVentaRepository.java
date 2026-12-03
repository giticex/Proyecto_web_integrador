package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.edu.utp.techzone.entity.DetalleVenta;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface DetalleVentaRepository extends JpaRepository<DetalleVenta, Integer> {
    List<DetalleVenta> findByVentaIdVenta(String idVenta);

    @Query("""
            select coalesce(sum(d.subtotal), 0) from DetalleVenta d
            where d.venta.persona.idPersona = :idPersona
              and d.venta.fechaEmision between :desde and :hasta
            """)
    BigDecimal sumVentasPorPersona(@Param("idPersona") String idPersona,
                                   @Param("desde") LocalDateTime desde,
                                   @Param("hasta") LocalDateTime hasta);

    @Query("""
            select coalesce(sum(d.subtotal), 0) from DetalleVenta d
            where d.venta.persona.idPersona = :idPersona
              and d.venta.fechaEmision between :desde and :hasta
              and lower(d.venta.medioPago.descripcion) = 'efectivo'
            """)
    BigDecimal sumVentasEfectivoPorPersona(@Param("idPersona") String idPersona,
                                           @Param("desde") LocalDateTime desde,
                                           @Param("hasta") LocalDateTime hasta);
}
