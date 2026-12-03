package pe.edu.utp.techzone.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Documentacion OpenAPI 3 expuesta en /v3/api-docs y Swagger UI en
 * /swagger-ui/index.html. Registra el esquema Bearer JWT para poder probar los
 * endpoints protegidos desde la propia interfaz.
 */
@Configuration
public class OpenApiConfig {

    private static final String ESQUEMA_BEARER = "bearerAuth";

    @Value("${app.openapi.server-url:http://localhost:8080}")
    private String serverUrl;

    @Bean
    public OpenAPI techzoneOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("TechZone API")
                        .version("1.0.0")
                        .description("""
                                API REST del sistema de facturacion TechZone.

                                Modulos: autenticacion JWT, productos, clientes, ventas,
                                cajas (apertura/cierre), devoluciones y notas de credito.

                                Para probar endpoints protegidos: ejecutar POST /api/auth/login,
                                copiar el campo `token` y pulsar **Authorize**.
                                """)
                        .contact(new Contact()
                                .name("Equipo TechZone - UTP")
                                .email("soporte@techzone.pe"))
                        .license(new License()
                                .name("Uso academico")
                                .url("https://www.utp.edu.pe")))
                .servers(List.of(
                        new Server().url(serverUrl).description("Servidor local"),
                        new Server().url("/").description("Mismo origen (proxy Nginx / Render)")))
                .components(new Components()
                        .addSecuritySchemes(ESQUEMA_BEARER, new SecurityScheme()
                                .name(ESQUEMA_BEARER)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Pegar el access token devuelto por /api/auth/login")))
                .addSecurityItem(new SecurityRequirement().addList(ESQUEMA_BEARER));
    }
}
