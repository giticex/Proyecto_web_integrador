package pe.edu.utp.techzone.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CerrarCajaRequest {

    @NotNull(message = "El monto contado es obligatorio")
    @DecimalMin(value = "0.00", message = "El monto contado no puede ser negativo")
    private BigDecimal montoDeclarado;

    @Size(max = 255, message = "Las observaciones no deben superar 255 caracteres")
    private String observaciones;
}
