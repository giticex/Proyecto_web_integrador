package pe.edu.utp.techzone.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "venta")
public class Venta {
    @Id
    @Column(name = "id_venta", length = 36)
    private String idVenta;

    // Comprador
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_cliente", referencedColumnName = "id_cliente", nullable = false)
    private Cliente cliente;

    // Vendedor / empleado que proceso la venta
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_persona", referencedColumnName = "id_persona", nullable = false)
    private Persona persona;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_tipo_documento", referencedColumnName = "id_documento", nullable = false)
    private TipoDocumento tipoDocumento;

    @Column(name = "numero_documento", nullable = false, length = 36)
    private String numeroDocumento;

    // Serie y correlativo SUNAT (B001 / F001 + numeracion). La BD tiene la
    // restriccion unica uk_venta_serie_correlativo, por lo que ambos campos
    // deben asignarse siempre antes de guardar la venta.
    @Column(name = "serie", nullable = false, length = 4)
    private String serie;

    @Column(name = "correlativo", nullable = false)
    private Integer correlativo;

    // Documento de identidad del comprador (DNI/RUC), distinto del número de comprobante
    @Column(name = "numero_documento_cliente", length = 15)
    private String numeroDocumentoCliente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_medio_pago", referencedColumnName = "id_medio_pago", nullable = false)
    private MedioPago medioPago;

    @Column(name = "fecha_emision", nullable = false)
    private LocalDateTime fechaEmision;
}
