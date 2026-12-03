package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.edu.utp.techzone.entity.Venta;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface VentaRepository extends JpaRepository<Venta, String> {
    List<Venta> findByClienteIdClienteOrderByFechaEmisionDesc(String idCliente);
    List<Venta> findByPersonaIdPersonaOrderByFechaEmisionDesc(String idPersona);
    List<Venta> findAllByOrderByFechaEmisionDesc();

    @Query("""
            select count(v) from Venta v
            where v.persona.idPersona = :idPersona
              and v.fechaEmision between :desde and :hasta
            """)
    long contarVentasPorPersona(@Param("idPersona") String idPersona,
                                @Param("desde") LocalDateTime desde,
                                @Param("hasta") LocalDateTime hasta);

    /**
     * Numeros de comprobante de una serie (formato SERIE-00000000). JPQL
     * portable: funciona igual en H2 (pruebas) y MySQL (produccion) sin
     * funciones nativas, y VentaService calcula el siguiente correlativo.
     */
    @Query("""
            select v.numeroDocumento from Venta v
            where v.numeroDocumento like concat(:serie, '-%')
            """)
    List<String> findNumerosDocumentoPorSerie(@Param("serie") String serie);

    /**
     * Mayor correlativo ya registrado para la serie (B001 / F001).
     * Se usa para calcular el siguiente consecutivo y asignarlo en Venta.
     */
    @Query("""
            select max(v.correlativo) from Venta v
            where v.serie = :serie
            """)
    Integer maxCorrelativoPorSerie(@Param("serie") String serie);

    @Query(value = """
        SELECT COALESCE(p.nombre, 'Sin ventas')
        FROM detalle_venta dv
        INNER JOIN producto p ON dv.id_producto = p.id_producto
        INNER JOIN venta v ON dv.id_venta = v.id_venta
        WHERE v.fecha_emision >= :desde
        GROUP BY p.nombre
        ORDER BY SUM(dv.cantidad) DESC
        LIMIT 1
        """, nativeQuery = true)
    String obtenerProductoMasVendidoDesde(@Param("desde") LocalDateTime desde);

    /**
     * Metricas del dashboard en JPQL portable: funciona en MySQL (produccion)
     * y en H2 (pruebas) sin funciones nativas que rompan el arranque.
     */
    @Query("""
            select count(v) from Venta v
            where v.fechaEmision >= :desde
            """)
    long contarVentasDesde(@Param("desde") LocalDateTime desde);

    @Query("""
            select count(distinct v.cliente.idCliente) from Venta v
            """)
    long contarClientesCompraron();

    @Query("""
            select coalesce(sum(d.subtotal), 0) from DetalleVenta d
            where d.venta.fechaEmision >= :desde
            """)
    BigDecimal sumIngresosDesde(@Param("desde") LocalDateTime desde);

    @Query("""
            select p.nombre from DetalleVenta d
            join d.producto p
            where d.venta.fechaEmision >= :desde
            group by p.nombre
            order by sum(d.cantidad) desc
            """)
    List<String> productosMasVendidosDesde(@Param("desde") LocalDateTime desde,
                                           org.springframework.data.domain.Pageable pageable);
}
