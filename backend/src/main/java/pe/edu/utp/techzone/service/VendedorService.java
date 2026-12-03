package pe.edu.utp.techzone.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.utp.techzone.dto.CrearVendedorRequest;
import pe.edu.utp.techzone.dto.VendedorDTO;
import pe.edu.utp.techzone.entity.Persona;
import pe.edu.utp.techzone.entity.RolUsuario;
import pe.edu.utp.techzone.entity.Usuario;
import pe.edu.utp.techzone.exception.BusinessException;
import pe.edu.utp.techzone.repository.PersonaRepository;
import pe.edu.utp.techzone.repository.UsuarioRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class VendedorService {
    private final UsuarioRepository usuarioRepository;
    private final PersonaRepository personaRepository;
    private final PasswordService passwordService;

    @Transactional(readOnly = true)
    public List<VendedorDTO> listar() {
        // Consulta nativa tolerante a datos legados: incluye rol NULL,
        // 'VENDEDOR', 'vendedor' y 'ROLE_VENDEDOR'. Si por algun motivo la
        // consulta nativa no esta disponible, se cae al filtro en memoria.
        try {
            List<Object[]> filas = usuarioRepository.listarVendedoresRaw();
            if (filas != null && !filas.isEmpty()) {
                return filas.stream().map(this::desdeFila).toList();
            }
        } catch (RuntimeException ignored) {
            // Fallback abajo (entidades JPA).
        }

        return usuarioRepository.findAllByOrderByIdUsuarioAsc()
                .stream()
                .filter(this::esVendedor)
                .map(this::toDTO)
                .sorted((a, b) -> String.valueOf(a.getUsuario())
                        .compareToIgnoreCase(String.valueOf(b.getUsuario())))
                .toList();
    }

    /** Mapea una fila cruda [id_usuario, usuario, rol, id_persona, ...]. */
    private VendedorDTO desdeFila(Object[] fila) {
        return VendedorDTO.builder()
                .idUsuario(aEntero(fila[0]))
                .usuario(aTexto(fila[1]))
                .rol(normalizarRol(aTexto(fila[2])))
                .idPersona(aTexto(fila[3]))
                .nombre(aTexto(fila[4]))
                .apellido(aTexto(fila[5]))
                .fechaNacimiento(aFecha(fila[6]))
                .correo(aTexto(fila[7]))
                .telefono(aTexto(fila[8]))
                .activo(aEntero(fila[9]) == null || aEntero(fila[9]) > 0)
                .build();
    }

    private String normalizarRol(String rol) {
        if (rol == null || rol.isBlank()) {
            return RolUsuario.VENDEDOR.name();
        }
        String limpio = rol.trim().toUpperCase();
        return limpio.startsWith("ROLE_") ? limpio.substring(5) : limpio;
    }

    private String aTexto(Object valor) {
        return valor == null ? null : String.valueOf(valor);
    }

    private Integer aEntero(Object valor) {
        return valor instanceof Number numero ? numero.intValue() : null;
    }

    private java.time.LocalDate aFecha(Object valor) {
        if (valor instanceof java.time.LocalDate fecha) return fecha;
        if (valor instanceof java.sql.Date fecha) return fecha.toLocalDate();
        if (valor instanceof java.sql.Timestamp ts) return ts.toLocalDateTime().toLocalDate();
        return null;
    }

    /** VENDEDOR explicito, o rol nulo (comportamiento historico del login). */
    private boolean esVendedor(Usuario usuario) {
        if (usuario == null) {
            return false;
        }
        if (usuario.getRol() == null) {
            return true;
        }
        String rol = usuario.getRol().name().toUpperCase();
        return rol.equals(RolUsuario.VENDEDOR.name()) || rol.equals("ROLE_" + RolUsuario.VENDEDOR.name());
    }

    @Transactional
    public VendedorDTO crear(CrearVendedorRequest request) {
        String username = request.getUsuario().trim();
        String idPersona = request.getIdPersona().trim();

        if (usuarioRepository.findByUsuario(username).isPresent()) {
            throw new BusinessException("El nombre de usuario ya está registrado");
        }
        if (personaRepository.existsById(idPersona)) {
            throw new BusinessException("La persona ya está registrada");
        }

        Persona persona = Persona.builder()
                .idPersona(idPersona)
                .nombre(request.getNombre().trim())
                .apellido(request.getApellido().trim())
                .fechaNacimiento(request.getFechaNacimiento())
                .correo(normalizar(request.getCorreo()))
                .telefono(normalizar(request.getTelefono()))
                .usuario(username)
                .build();
        personaRepository.save(persona);

        Usuario vendedor = Usuario.builder()
                .usuario(username)
                .contrasena(passwordService.preparar(request.getContrasena()))
                .rol(RolUsuario.VENDEDOR)
                .persona(persona)
                .build();

        return toDTO(usuarioRepository.save(vendedor));
    }

    private VendedorDTO toDTO(Usuario usuario) {
        Persona persona = usuario.getPersona();
        return VendedorDTO.builder()
                .idUsuario(usuario.getIdUsuario())
                .idPersona(persona.getIdPersona())
                .nombre(persona.getNombre())
                .apellido(persona.getApellido())
                .fechaNacimiento(persona.getFechaNacimiento())
                .correo(persona.getCorreo())
                .telefono(persona.getTelefono())
                .usuario(usuario.getUsuario())
                .rol(usuario.getRol() == null ? RolUsuario.VENDEDOR.name() : usuario.getRol().name())
                .activo(usuario.getContrasena() != null && !usuario.getContrasena().isBlank())
                .build();
    }

    private String normalizar(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}