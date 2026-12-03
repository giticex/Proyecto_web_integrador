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
import pe.edu.utp.techzone.dto.AbrirCajaRequest;
import pe.edu.utp.techzone.dto.CajaDTO;
import pe.edu.utp.techzone.dto.CerrarCajaRequest;
import pe.edu.utp.techzone.security.UsuarioAutenticado;
import pe.edu.utp.techzone.service.CajaService;

import java.util.List;

@RestController
@RequestMapping("/api/cajas")
@RequiredArgsConstructor
public class CajaController {

    private final CajaService cajaService;

    @PostMapping("/abrir")
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<CajaDTO> abrir(@Valid @RequestBody AbrirCajaRequest request,
                                         @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cajaService.abrir(request, usuario));
    }

    @PostMapping("/{id}/cerrar")
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<CajaDTO> cerrar(@PathVariable Long id,
                                          @Valid @RequestBody CerrarCajaRequest request,
                                          @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(cajaService.cerrar(id, request, usuario));
    }

    @GetMapping("/activa")
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<CajaDTO> activa(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(cajaService.activa(usuario));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<CajaDTO>> listar() {
        return ResponseEntity.ok(cajaService.listar());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDEDOR', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<CajaDTO> buscar(@PathVariable Long id,
                                          @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(cajaService.buscar(id, usuario));
    }
}
