package pe.edu.utp.techzone.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MovimientoCajaDTO {
    private Long idMovimiento;
    private String tipo;
    private BigDecimal monto;
    private String concepto;
    private String referencia;
    private LocalDateTime fecha;
}
