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
public class NotaCreditoDTO {
    private Long idNotaCredito;
    private String serie;
    private Integer correlativo;
    private String numero;
    private String idVenta;
    private String numeroDocumentoVenta;
    private String cliente;
    private BigDecimal total;
    private String motivo;
    private LocalDateTime fechaEmision;
    private String estado;
}
