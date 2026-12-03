package pe.edu.utp.techzone.integration;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Flujo end-to-end real sobre H2: login JWT, productos, venta, caja,
 * devolucion con nota de credito y consulta de notas.
 *
 * <p>La clase es transaccional: cada prueba hace rollback y no contamina las
 * demas, por lo que el contexto de Spring se puede reutilizar.</p>
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("h2")
@Transactional
class TechZoneApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    private String login(String usuario, String password) throws Exception {
        String cuerpo = """
                {"idCliente":"%s","password":"%s"}
                """.formatted(usuario, password);

        String respuesta = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andReturn().getResponse().getContentAsString();

        String token = JsonPath.read(respuesta, "$.token");
        assertThat(token).isNotBlank();
        return token;
    }

    @Test
    @DisplayName("Login de administrador y validacion del token JWT en /api/auth/me")
    void loginYValidacionDeToken() throws Exception {
        String token = login("admin", "123456");

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario").value("admin"))
                .andExpect(jsonPath("$.rol").value("ADMIN"));

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer token.invalido.firma"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Productos: listado, alta, consulta, actualizacion y baja (ADMIN)")
    void crudDeProductos() throws Exception {
        String token = login("admin", "123456");

        mockMvc.perform(get("/api/productos").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(org.hamcrest.Matchers.greaterThan(0)));

        String nuevo = """
                {"idProducto":9001,"nombre":"Monitor QA","stock":5,"precio":399.90,"categoria":"QA"}
                """;

        mockMvc.perform(post("/api/productos")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(nuevo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idProducto").value(9001))
                .andExpect(jsonPath("$.nombre").value("Monitor QA"));

        mockMvc.perform(get("/api/productos/9001").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(5));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/productos/9001")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Monitor QA v2","stock":7,"precio":419.90,"categoria":"QA"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Monitor QA v2"))
                .andExpect(jsonPath("$.stock").value(7));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/api/productos/9001")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/productos/9001").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Venta, apertura y cierre de caja, devolucion con nota de credito")
    void flujoVentaCajaDevolucionYNotaCredito() throws Exception {
        String tokenAdmin = login("admin", "123456");
        // La operacion de caja/venta es exclusiva del VENDEDOR.
        String token = login("vendedor", "123456");

        // 1. Producto base para la venta (gestion ADMIN)
        mockMvc.perform(post("/api/productos")
                        .header("Authorization", "Bearer " + tokenAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idProducto":9002,"nombre":"Teclado QA","stock":10,"precio":100.00,"categoria":"QA"}
                                """))
                .andExpect(status().isOk());

        // 1b. El ADMIN no puede vender (segregacion de funciones -> 403)
        mockMvc.perform(post("/api/ventas")
                        .header("Authorization", "Bearer " + tokenAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idCliente":"CLI001",
                                  "tipoDocumento":"TD001",
                                  "medioPago":"MP001",
                                  "numeroDocumento":"12345678",
                                  "items":[{"idProducto":9002,"cantidad":1}]
                                }
                                """))
                .andExpect(status().isForbidden());

        // 2. Apertura de caja con fondo inicial
        String cajaJson = mockMvc.perform(post("/api/cajas/abrir")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"montoInicial":200.00,"observaciones":"Apertura de prueba QA"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("ABIERTA"))
                .andExpect(jsonPath("$.montoInicial").value(200.00))
                .andReturn().getResponse().getContentAsString();

        int idCaja = JsonPath.read(cajaJson, "$.idCaja");

        // 3. La caja activa se recupera desde MySQL/H2
        mockMvc.perform(get("/api/cajas/activa").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idCaja").value(idCaja))
                .andExpect(jsonPath("$.estado").value("ABIERTA"));

        // 4. Venta en efectivo a un cliente existente
        String ventaJson = mockMvc.perform(post("/api/ventas")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idCliente":"CLI001",
                                  "tipoDocumento":"TD001",
                                  "medioPago":"MP001",
                                  "numeroDocumento":"12345678",
                                  "items":[{"idProducto":9002,"cantidad":2}]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.numeroDocumento").value(org.hamcrest.Matchers.matchesPattern("B001-\\d{8}")))
                .andExpect(jsonPath("$.total").value(200.00))
                .andReturn().getResponse().getContentAsString();

        String idVenta = JsonPath.read(ventaJson, "$.idVenta");

        // 5. Devolucion: reingresa stock, registra egreso y emite nota de credito
        mockMvc.perform(post("/api/devoluciones")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idVenta":"%s",
                                  "motivo":"Producto defectuoso",
                                  "observaciones":"Devolucion de prueba QA",
                                  "items":[{"idProducto":9002,"cantidad":1}]
                                }
                                """.formatted(idVenta)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.idDevolucion").isNumber())
                .andExpect(jsonPath("$.monto").value(100.00))
                .andExpect(jsonPath("$.notaCredito.numero").value(org.hamcrest.Matchers.matchesPattern("B001-\\d{8}")))
                .andExpect(jsonPath("$.notaCredito.total").value(100.00));

        // 6. El stock reingresado quedo en 9 (10 - 2 vendidos + 1 devuelto)
        mockMvc.perform(get("/api/productos/9002").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(9));

        // 7. Consultas de auditoria (ADMIN ve el historial global)
        mockMvc.perform(get("/api/devoluciones").header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get("/api/notas-credito").header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].numero").isNotEmpty())
                .andExpect(jsonPath("$[0].idVenta").value(idVenta));

        // 7b. El VENDEDOR tambien puede consultar sus notas sin 403
        mockMvc.perform(get("/api/notas-credito").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        // 8. Cierre de caja: fondo 200 + venta efectivo 200 - egreso 100 = 300 esperado
        mockMvc.perform(post("/api/cajas/" + idCaja + "/cerrar")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"montoDeclarado":300.00,"observaciones":"Cierre de prueba QA"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CERRADA"))
                .andExpect(jsonPath("$.montoEsperado").value(300.00))
                .andExpect(jsonPath("$.diferencia").value(0.00));

        // 9. Un segundo cierre sobre la misma caja devuelve 409 Conflict
        mockMvc.perform(post("/api/cajas/" + idCaja + "/cerrar")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"montoDeclarado":300.00}
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("OpenAPI y Swagger UI son publicos y documentan los endpoints")
    void openApiYSwaggerPublicos() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists())
                .andExpect(jsonPath("$.info.title").value("TechZone API"))
                .andExpect(jsonPath("$.paths['/api/cajas/abrir']").exists())
                .andExpect(jsonPath("$.paths['/api/devoluciones']").exists())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"));

        mockMvc.perform(get("/swagger-ui/index.html"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Gestion de usuarios: el vendedor existente se lista con rol y estado")
    void listadoDeVendedoresIncluyeAlVendedorDemo() throws Exception {
        String token = login("admin", "123456");

        mockMvc.perform(get("/api/vendedores").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[*].usuario", org.hamcrest.Matchers.hasItem("vendedor")))
                .andExpect(jsonPath("$[?(@.usuario=='vendedor')].rol").value("VENDEDOR"))
                .andExpect(jsonPath("$[?(@.usuario=='vendedor')].activo").value(true));
    }

    @Test
    @DisplayName("Un CLIENTE recibe 403 al abrir caja o registrar devolucion")
    void seguridadPorRolCliente() throws Exception {
        String tokenCliente = login("CLI001", "123456");

        // Puede consultar su catalogo
        mockMvc.perform(get("/api/productos").header("Authorization", "Bearer " + tokenCliente))
                .andExpect(status().isOk());

        // No puede abrir caja
        mockMvc.perform(post("/api/cajas/abrir")
                        .header("Authorization", "Bearer " + tokenCliente)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"montoInicial":100.00}
                                """))
                .andExpect(status().isForbidden());

        // No puede registrar devoluciones
        mockMvc.perform(post("/api/devoluciones")
                        .header("Authorization", "Bearer " + tokenCliente)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idVenta":"VEN001",
                                  "motivo":"Intento no autorizado",
                                  "items":[{"idProducto":1,"cantidad":1}]
                                }
                                """))
                .andExpect(status().isForbidden());

        // No puede listar cajas (solo ADMIN)
        mockMvc.perform(get("/api/cajas").header("Authorization", "Bearer " + tokenCliente))
                .andExpect(status().isForbidden());

        // No puede crear productos
        mockMvc.perform(post("/api/productos")
                        .header("Authorization", "Bearer " + tokenCliente)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idProducto":9003,"nombre":"Hack","stock":1,"precio":1.00,"categoria":"X"}
                                """))
                .andExpect(status().isForbidden());
    }
}
