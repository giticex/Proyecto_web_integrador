package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.edu.utp.techzone.entity.MovimientoCaja;
import pe.edu.utp.techzone.entity.TipoMovimientoCaja;

import java.math.BigDecimal;
import java.util.List;

public interface MovimientoCajaRepository extends JpaRepository<MovimientoCaja, Long> {

    List<MovimientoCaja> findByCajaIdCajaOrderByFechaDesc(Long idCaja);

    @Query("""
            select coalesce(sum(m.monto), 0) from MovimientoCaja m
            where m.caja.idCaja = :idCaja and m.tipo = :tipo
            """)
    BigDecimal sumPorCajaYTipo(@Param("idCaja") Long idCaja, @Param("tipo") TipoMovimientoCaja tipo);
}
