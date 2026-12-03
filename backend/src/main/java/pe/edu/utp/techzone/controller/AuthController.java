package pe.edu.utp.techzone.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.utp.techzone.dto.AuthResponseDTO;
import pe.edu.utp.techzone.dto.LoginRequest;
import pe.edu.utp.techzone.service.AuthService;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/login")
    public AuthResponseDTO login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        AuthResponseDTO respuesta = authService.login(request);
        if (http.getSession(false) != null) http.getSession(false).invalidate();
        http.getSession(true).setAttribute("rol", respuesta.getRol());
        http.getSession(true).setAttribute("usuario", respuesta.getUsuario());
        return respuesta;
    }

    @PostMapping("/logout")
    public void logout(HttpServletRequest http) {
        if (http.getSession(false) != null) http.getSession(false).invalidate();
    }
}
