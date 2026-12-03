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
public class DevolucionDTO {
    private Long idDevolucion;
    private String idVenta;
    private String numeroDocumentoVenta;
    private String cliente;
    private String motivo;
    private BigDecimal monto;
    private LocalDateTime fechaRegistro;
    private String estado;
    private String observaciones;
    private List<DevolucionItemDTO> items;
    private NotaCreditoDTO notaCredito;
}
