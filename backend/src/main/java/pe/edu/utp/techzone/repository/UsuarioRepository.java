package pe.edu.utp.techzone.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import pe.edu.utp.techzone.entity.RolUsuario;
import pe.edu.utp.techzone.entity.Usuario;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {
    @EntityGraph(attributePaths = "persona")
    Optional<Usuario> findByUsuario(String usuario);

    @EntityGraph(attributePaths = "persona")
    List<Usuario> findAllByRol(RolUsuario rol);

    /**
     * Todos los usuarios con su persona precargada. Se usa para listar
     * vendedores de forma tolerante a datos legados (rol NULL o almacenado
     * como texto 'ROLE_VENDEDOR'), igual que hace el login.
     */
    @EntityGraph(attributePaths = "persona")
    List<Usuario> findAllByOrderByIdUsuarioAsc();

    /**
     * Vendedores leidos como TEXTO (sin convertir a enum), tolerando datos
     * legados: rol NULL, 'VENDEDOR', 'vendedor' o 'ROLE_VENDEDOR'.
     * Columnas: id_usuario, usuario, rol, id_persona, nombre, apellido,
     * fecha_nacimiento, correo, telefono, activo.
     */
    @Query(value = """
            SELECT u.id_usuario,
                   u.usuario,
                   u.rol,
                   p.id_persona,
                   p.nombre,
                   p.apellido,
                   p.fecha_nacimiento,
                   p.correo,
                   p.telefono,
                   CASE WHEN u.contrasena IS NULL OR TRIM(u.contrasena) = '' THEN 0 ELSE 1 END AS activo
            FROM usuario u
            INNER JOIN persona p ON p.id_persona = u.id_persona
            WHERE u.rol IS NULL
               OR UPPER(u.rol) IN ('VENDEDOR', 'ROLE_VENDEDOR')
            ORDER BY u.usuario
            """, nativeQuery = true)
    List<Object[]> listarVendedoresRaw();
}
