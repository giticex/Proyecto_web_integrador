package pe.edu.utp.techzone.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.utp.techzone.dto.DashboardDTO;
import pe.edu.utp.techzone.repository.ClienteRepository;
import pe.edu.utp.techzone.repository.ProductoRepository;
import pe.edu.utp.techzone.repository.VentaRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class DashboardService {
    private final ProductoRepository productoRepository;
    private final ClienteRepository clienteRepository;
    private final VentaRepository ventaRepository;
    private final ParametroService parametroService;

    @Transactional(readOnly = true)
    public DashboardDTO obtenerResumen() {
        LocalDateTime ahora = LocalDateTime.now();
        LocalDateTime inicioSemana = ahora.toLocalDate().minusDays(6).atStartOfDay();
        LocalDateTime inicioMes = ahora.withDayOfMonth(1).toLocalDate().atStartOfDay();

        return DashboardDTO.builder()
                .totalProductos(productoRepository.count())
                .totalClientes(clienteRepository.count())
                .productosAgotados(productoRepository.countByStockLessThanEqual(0))
                .stockCritico((int) productoRepository.countByStockLessThanEqual(5))
                .ventasSemana(ventaRepository.contarVentasDesde(inicioSemana))
                .clientesCompraron(ventaRepository.contarClientesCompraron())
                .ingresosSemana(valor(ventaRepository.sumIngresosDesde(inicioSemana)))
                .ingresosMes(valor(ventaRepository.sumIngresosDesde(inicioMes)))
                .igvPorcentaje(parametroService.obtenerIgvPorcentaje())
                .productoMasVendidoMes(masVendido(ventaRepository.productosMasVendidosDesde(inicioMes, PageRequest.of(0, 1))))
                .productoMasVendidoSemana(masVendido(ventaRepository.productosMasVendidosDesde(inicioSemana, PageRequest.of(0, 1))))
                .build();
    }

    private String masVendido(java.util.List<String> productos) {
        return productos == null || productos.isEmpty() ? "Sin ventas" : normalizarTexto(productos.get(0));
    }

    private String normalizarTexto(String texto) {
        return texto == null || texto.isBlank() ? "Sin ventas" : texto;
    }

    private BigDecimal valor(BigDecimal monto) {
        return monto == null ? BigDecimal.ZERO : monto;
    }
}
