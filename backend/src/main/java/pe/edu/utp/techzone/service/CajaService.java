package pe.edu.utp.techzone.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.utp.techzone.dto.AbrirCajaRequest;
import pe.edu.utp.techzone.dto.CajaDTO;
import pe.edu.utp.techzone.dto.CerrarCajaRequest;
import pe.edu.utp.techzone.dto.MovimientoCajaDTO;
import pe.edu.utp.techzone.entity.Caja;
import pe.edu.utp.techzone.entity.EstadoCaja;
import pe.edu.utp.techzone.entity.MovimientoCaja;
import pe.edu.utp.techzone.entity.TipoMovimientoCaja;
import pe.edu.utp.techzone.entity.Usuario;
import pe.edu.utp.techzone.exception.ConflictException;
import pe.edu.utp.techzone.exception.NotFoundException;
import pe.edu.utp.techzone.repository.CajaRepository;
import pe.edu.utp.techzone.repository.DetalleVentaRepository;
import pe.edu.utp.techzone.repository.MovimientoCajaRepository;
import pe.edu.utp.techzone.repository.UsuarioRepository;
import pe.edu.utp.techzone.repository.VentaRepository;
import pe.edu.utp.techzone.security.UsuarioAutenticado;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CajaService {

    private final CajaRepository cajaRepository;
    private final MovimientoCajaRepository movimientoCajaRepository;
    private final VentaRepository ventaRepository;
    private final DetalleVentaRepository detalleVentaRepository;
    private final UsuarioRepository usuarioRepository;

    @Transactional
    public CajaDTO abrir(AbrirCajaRequest request, UsuarioAutenticado autenticado) {
        Usuario usuario = usuarioActual(autenticado);

        if (cajaRepository.existsByUsuarioUsuarioAndEstado(usuario.getUsuario(), EstadoCaja.ABIERTA)) {
            throw new ConflictException("Ya existe una caja abierta para el usuario " + usuario.getUsuario());
        }

        Caja caja = Caja.builder()
                .usuario(usuario)
                .fechaApertura(LocalDateTime.now())
                .montoInicial(request.getMontoInicial())
                .estado(EstadoCaja.ABIERTA)
                .observaciones(recortar(request.getObservaciones()))
                .build();

        return toDTO(cajaRepository.save(caja));
    }

    @Transactional
    public CajaDTO cerrar(Long idCaja, CerrarCajaRequest request, UsuarioAutenticado autenticado) {
        Caja caja = obtenerEntidad(idCaja);
        validarPropietario(caja, autenticado);

        if (caja.getEstado() == EstadoCaja.CERRADA) {
            throw new ConflictException("La caja " + idCaja + " ya fue cerrada");
        }

        LocalDateTime cierre = LocalDateTime.now();
        Resumen resumen = calcularResumen(caja, cierre);

        caja.setFechaCierre(cierre);
        caja.setMontoDeclarado(request.getMontoDeclarado());
        caja.setMontoEsperado(resumen.esperado());
        caja.setDiferencia(request.getMontoDeclarado().subtract(resumen.esperado()));
        caja.setEstado(EstadoCaja.CERRADA);
        if (request.getObservaciones() != null) {
            caja.setObservaciones(recortar(request.getObservaciones()));
        }

        return toDTO(cajaRepository.save(caja));
    }

    @Transactional(readOnly = true)
    public CajaDTO activa(UsuarioAutenticado autenticado) {
        return cajaRepository
                .findFirstByUsuarioUsuarioAndEstadoOrderByFechaAperturaDesc(autenticado.usuario(), EstadoCaja.ABIERTA)
                .map(this::toDTO)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<CajaDTO> listar() {
        return cajaRepository.findAllByOrderByFechaAperturaDesc()
                .stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public CajaDTO buscar(Long idCaja, UsuarioAutenticado autenticado) {
        Caja caja = obtenerEntidad(idCaja);
        validarPropietario(caja, autenticado);
        return toDTO(caja);
    }

    @Transactional(readOnly = true)
    public Caja obtenerEntidad(Long idCaja) {
        return cajaRepository.findById(idCaja)
                .orElseThrow(() -> new NotFoundException("Caja no encontrada"));
    }

    public CajaDTO toDTO(Caja caja) {
        LocalDateTime hasta = caja.getFechaCierre() != null ? caja.getFechaCierre() : LocalDateTime.now();
        Resumen resumen = calcularResumen(caja, hasta);

        List<MovimientoCajaDTO> movimientos = movimientoCajaRepository
                .findByCajaIdCajaOrderByFechaDesc(caja.getIdCaja())
                .stream()
                .map(this::toDTO)
                .toList();

        return CajaDTO.builder()
                .idCaja(caja.getIdCaja())
                .usuario(caja.getUsuario().getUsuario())
                .cajero(nombreCajero(caja.getUsuario()))
                .estado(caja.getEstado().name())
                .fechaApertura(caja.getFechaApertura())
                .fechaCierre(caja.getFechaCierre())
                .montoInicial(caja.getMontoInicial())
                .montoDeclarado(caja.getMontoDeclarado())
                .montoEsperado(resumen.esperado())
                .diferencia(caja.getMontoDeclarado() != null
                        ? caja.getMontoDeclarado().subtract(resumen.esperado())
                        : null)
                .observaciones(caja.getObservaciones())
                .cantidadVentas(resumen.cantidadVentas())
                .totalVentas(resumen.totalVentas())
                .ventasEfectivo(resumen.ventasEfectivo())
                .ingresos(resumen.ingresos())
                .egresos(resumen.egresos())
                .movimientos(movimientos)
                .build();
    }

    private Resumen calcularResumen(Caja caja, LocalDateTime hasta) {
        String idPersona = caja.getUsuario().getPersona().getIdPersona();
        LocalDateTime desde = caja.getFechaApertura();

        BigDecimal totalVentas = ceroSiNulo(
                detalleVentaRepository.sumVentasPorPersona(idPersona, desde, hasta));
        BigDecimal ventasEfectivo = ceroSiNulo(
                detalleVentaRepository.sumVentasEfectivoPorPersona(idPersona, desde, hasta));
        long cantidadVentas = ventaRepository.contarVentasPorPersona(idPersona, desde, hasta);

        BigDecimal ingresos = ceroSiNulo(
                movimientoCajaRepository.sumPorCajaYTipo(caja.getIdCaja(), TipoMovimientoCaja.INGRESO));
        BigDecimal egresos = ceroSiNulo(
                movimientoCajaRepository.sumPorCajaYTipo(caja.getIdCaja(), TipoMovimientoCaja.EGRESO));

        BigDecimal esperado = ceroSiNulo(caja.getMontoInicial())
                .add(ventasEfectivo)
                .add(ingresos)
                .subtract(egresos);

        return new Resumen(cantidadVentas, totalVentas, ventasEfectivo, ingresos, egresos, esperado);
    }

    private void validarPropietario(Caja caja, UsuarioAutenticado autenticado) {
        boolean esAdmin = "ADMIN".equals(autenticado.rol()) || "SUPER_ADMIN".equals(autenticado.rol());
        if (!esAdmin && !caja.getUsuario().getUsuario().equals(autenticado.usuario())) {
            throw new AccessDeniedException("Solo puede operar su propia caja");
        }
    }

    private Usuario usuarioActual(UsuarioAutenticado autenticado) {
        return usuarioRepository.findByUsuario(autenticado.usuario())
                .orElseThrow(() -> new NotFoundException(
                        "El usuario autenticado no es un empleado con caja asignada"));
    }

    private String nombreCajero(Usuario usuario) {
        if (usuario.getPersona() == null) {
            return usuario.getUsuario();
        }
        return (usuario.getPersona().getNombre() + " " + usuario.getPersona().getApellido()).trim();
    }

    private MovimientoCajaDTO toDTO(MovimientoCaja movimiento) {
        return MovimientoCajaDTO.builder()
                .idMovimiento(movimiento.getIdMovimiento())
                .tipo(movimiento.getTipo().name())
                .monto(movimiento.getMonto())
                .concepto(movimiento.getConcepto())
                .referencia(movimiento.getReferencia())
                .fecha(movimiento.getFecha())
                .build();
    }

    private BigDecimal ceroSiNulo(BigDecimal valor) {
        return valor != null ? valor : BigDecimal.ZERO;
    }

    private String recortar(String texto) {
        if (texto == null) {
            return null;
        }
        String limpio = texto.trim();
        return limpio.isEmpty() ? null : limpio;
    }

    private record Resumen(long cantidadVentas,
                           BigDecimal totalVentas,
                           BigDecimal ventasEfectivo,
                           BigDecimal ingresos,
                           BigDecimal egresos,
                           BigDecimal esperado) {
    }
}
