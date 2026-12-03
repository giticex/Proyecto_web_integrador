package pe.edu.utp.techzone.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.utp.techzone.dto.NotaCreditoDTO;
import pe.edu.utp.techzone.security.UsuarioAutenticado;
import pe.edu.utp.techzone.service.NotaCreditoService;

import java.util.List;

@RestController
@RequestMapping("/api/notas-credito")
@RequiredArgsConstructor
public class NotaCreditoController {

    private final NotaCreditoService notaCreditoService;

    /** Auditoria: ADMIN y SUPER_ADMIN ven todo; VENDEDOR solo lo suyo. */
    @GetMapping
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<NotaCreditoDTO>> listar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(notaCreditoService.listar(usuario));
    }

    /** El cliente autenticado solo consulta las notas de sus propias ventas. */
    @GetMapping("/mias")
    @PreAuthorize("hasRole('CLIENTE')")
    public ResponseEntity<List<NotaCreditoDTO>> mias(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(notaCreditoService.porCliente(usuario.usuario()));
    }

    @GetMapping("/venta/{idVenta}")
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<NotaCreditoDTO>> porVenta(@PathVariable String idVenta) {
        return ResponseEntity.ok(notaCreditoService.porVenta(idVenta));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('CLIENTE', 'VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<NotaCreditoDTO> buscar(@PathVariable Long id,
                                                 @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(notaCreditoService.buscar(id, usuario));
    }
}
