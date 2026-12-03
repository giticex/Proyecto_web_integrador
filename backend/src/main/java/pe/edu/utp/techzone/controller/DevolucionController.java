package pe.edu.utp.techzone.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.utp.techzone.dto.DevolucionDTO;
import pe.edu.utp.techzone.dto.RegistrarDevolucionRequest;
import pe.edu.utp.techzone.security.UsuarioAutenticado;
import pe.edu.utp.techzone.service.DevolucionService;

import java.util.List;

@RestController
@RequestMapping("/api/devoluciones")
@RequiredArgsConstructor
public class DevolucionController {

    private final DevolucionService devolucionService;

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<DevolucionDTO> registrar(@Valid @RequestBody RegistrarDevolucionRequest request,
                                                   @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(devolucionService.registrar(request, usuario));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<DevolucionDTO>> listar() {
        return ResponseEntity.ok(devolucionService.listar());
    }

    @GetMapping("/venta/{idVenta}")
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<DevolucionDTO>> porVenta(@PathVariable String idVenta) {
        return ResponseEntity.ok(devolucionService.porVenta(idVenta));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<DevolucionDTO> buscar(@PathVariable Long id) {
        return ResponseEntity.ok(devolucionService.buscar(id));
    }
}
