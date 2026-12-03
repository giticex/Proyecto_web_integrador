package pe.edu.utp.techzone.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegistrarDevolucionRequest {

    @NotBlank(message = "El id de la venta es obligatorio")
    private String idVenta;

    @NotBlank(message = "El motivo de la devolucion es obligatorio")
    @Size(max = 255, message = "El motivo no debe superar 255 caracteres")
    private String motivo;

    @Size(max = 255, message = "Las observaciones no deben superar 255 caracteres")
    private String observaciones;

    @NotEmpty(message = "Debe indicar al menos un producto a devolver")
    private List<@Valid DevolucionItemRequest> items;
}
