package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.edu.utp.techzone.entity.Caja;
import pe.edu.utp.techzone.entity.EstadoCaja;

import java.util.List;
import java.util.Optional;

public interface CajaRepository extends JpaRepository<Caja, Long> {

    boolean existsByUsuarioUsuarioAndEstado(String usuario, EstadoCaja estado);

    Optional<Caja> findFirstByUsuarioUsuarioAndEstadoOrderByFechaAperturaDesc(String usuario, EstadoCaja estado);

    List<Caja> findByUsuarioUsuarioOrderByFechaAperturaDesc(String usuario);

    List<Caja> findAllByOrderByFechaAperturaDesc();
}
