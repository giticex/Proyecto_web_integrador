package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.edu.utp.techzone.entity.Devolucion;

import java.util.List;

public interface DevolucionRepository extends JpaRepository<Devolucion, Long> {

    List<Devolucion> findAllByOrderByFechaRegistroDesc();

    List<Devolucion> findByVentaIdVentaOrderByFechaRegistroDesc(String idVenta);
}
