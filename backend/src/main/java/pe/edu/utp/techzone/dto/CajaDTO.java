package pe.edu.utp.techzone.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CajaDTO {
    private Long idCaja;
    private String usuario;
    private String cajero;
    private String estado;
    private LocalDateTime fechaApertura;
    private LocalDateTime fechaCierre;
    private BigDecimal montoInicial;
    private BigDecimal montoDeclarado;
    private BigDecimal montoEsperado;
    private BigDecimal diferencia;
    private String observaciones;
    private long cantidadVentas;
    private BigDecimal totalVentas;
    private BigDecimal ventasEfectivo;
    private BigDecimal ingresos;
    private BigDecimal egresos;
    private List<MovimientoCajaDTO> movimientos;
}
