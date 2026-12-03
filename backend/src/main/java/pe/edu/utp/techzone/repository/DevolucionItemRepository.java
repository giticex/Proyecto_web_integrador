package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.edu.utp.techzone.entity.DevolucionItem;
import pe.edu.utp.techzone.entity.EstadoDevolucion;

import java.util.List;

public interface DevolucionItemRepository extends JpaRepository<DevolucionItem, Long> {

    List<DevolucionItem> findByDevolucionIdDevolucion(Long idDevolucion);

    @Query("""
            select coalesce(sum(i.cantidad), 0) from DevolucionItem i
            where i.devolucion.venta.idVenta = :idVenta
              and i.producto.idProducto = :idProducto
              and i.devolucion.estado = :estado
            """)
    long sumCantidadDevuelta(@Param("idVenta") String idVenta,
                             @Param("idProducto") Integer idProducto,
                             @Param("estado") EstadoDevolucion estado);
}
