# TechZone - Sistema de Facturación Web

Sistema de punto de venta y facturación electrónica para una tienda de tecnología.
Incluye una SPA en React, una API REST en Spring Boot con seguridad JWT, base de
datos MySQL y despliegue contenerizado con Docker.

## 1. Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Backend | Java 24, Spring Boot 4.0.6, Spring Security, Spring Data JPA |
| Seguridad | JWT (jjwt 0.12.6), BCrypt, `@PreAuthorize` por rol, blacklist de tokens |
| Frontend | React 19, Vite 8, React Router DOM, Lucide Icons |
| Base de datos | MySQL 8.0 (H2 opcional para pruebas) |
| Pruebas | JUnit 5, Mockito, MockMvc (`@SpringBootTest` + H2), Spring Boot Test |
| DevOps | Docker multi-stage, Docker Compose, Nginx |
| Documentación | Markdown + OpenAPI 3 / Swagger UI + colección Postman |

## 2. Arquitectura

```text
Proyecto_web_integrador/
├── .github/workflows/ci.yml   CI: mvn verify + npm build + docker build
├── backend/                  API REST Spring Boot (solo REST, sin JSF)
│   ├── src/main/java/...     controller / service / repository / entity / security
│   ├── src/test/java/...     pruebas unitarias e integracion MockMvc
│   └── Dockerfile            build Maven + runtime JRE 24
├── frontend/                 SPA React + Vite
│   ├── src/routes/           ProtectedRoute y mapa de rutas
│   ├── src/services/api.js   interceptor HTTP centralizado
│   ├── nginx.conf            SPA fallback + proxy /api
│   └── Dockerfile            build Node + runtime Nginx
├── database/                 script MySQL y procedimientos
├── docs/                     pruebas, endpoints/pantallas, despliegue, Postman
├── docker-compose.yml        MySQL + backend + frontend
└── README.md
```

Flujo de autenticación:

1. `POST /api/auth/login` valida credenciales (empleado o cliente) y devuelve
   `token` (access, 1 h) y `refreshToken` (7 días).
2. El frontend guarda la sesión y el interceptor agrega
   `Authorization: Bearer <token>` a cada petición.
3. `JwtAuthenticationFilter` valida firma, expiración y blacklist, y publica el
   principal con authorities `ROLE_ADMIN`, `ROLE_VENDEDOR` o `ROLE_CLIENTE`.
4. `@PreAuthorize` restringe cada endpoint según el rol.
5. Ante un 401 el interceptor llama a `POST /api/auth/refresh` una vez y
   reintenta la petición original.
6. `POST /api/auth/logout` revoca access y refresh tokens en la blacklist.

## 3. Roles y credenciales de demostración

| Rol | Usuario | Contraseña | Pantalla inicial |
| --- | --- | --- | --- |
| ADMIN | `admin` | `123456` | `/dashboard` |
| VENDEDOR | `vendedor` | `123456` | `/apertura` (continúa al POS si ya hay caja abierta) |
| CLIENTE | `CLI001` | `123456` | `/productos` |

> El usuario `vendedor` se crea al ejecutar `database/script_mysql.sql`. En una
> base ya existente usar la pantalla **Gestión de Usuarios** (ADMIN) o el
> endpoint `POST /api/vendedores`.

## 4. Endpoints principales

| Método | Endpoint | Roles | Descripción |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Público | Login y emisión de tokens |
| POST | `/api/auth/refresh` | Público (refresh válido) | Renueva access token |
| POST | `/api/auth/logout` | Autenticado | Revoca tokens |
| GET | `/api/auth/me` | Autenticado | Datos del usuario del token |
| GET | `/api/productos` | Autenticado | Lista productos |
| POST/PUT/DELETE | `/api/productos/**` | ADMIN | Gestión de productos |
| GET | `/api/clientes` | ADMIN, VENDEDOR | Lista clientes |
| POST | `/api/clientes/registro` | Público | Registro de cliente |
| POST | `/api/ventas` | Autenticado | Registra venta con usuario del JWT |
| GET | `/api/ventas` | ADMIN, VENDEDOR | Lista ventas |
| GET | `/api/ventas/{id}` | Autenticado | Detalle de venta |
| GET | `/api/ventas/cliente/{id}` | ADMIN, VENDEDOR o el propio cliente | Historial |
| GET | `/api/dashboard` | ADMIN | Métricas |
| GET | `/api/vendedores` | ADMIN | Lista vendedores |
| POST | `/api/vendedores` | ADMIN | Crea vendedor |
| GET | `/api/catalogos/*` | Autenticado | Tipos de documento y medios de pago |
| POST | `/api/cajas/abrir` | VENDEDOR, ADMIN | Apertura de caja con fondo inicial |
| POST | `/api/cajas/{id}/cerrar` | VENDEDOR, ADMIN | Cierre con arqueo y diferencia |
| GET | `/api/cajas/activa` | VENDEDOR, ADMIN | Caja abierta del usuario |
| GET | `/api/cajas` | ADMIN | Auditoría de todos los turnos |
| POST | `/api/devoluciones` | VENDEDOR, ADMIN | Devolución + stock + nota de crédito |
| GET | `/api/devoluciones` | ADMIN | Auditoría de devoluciones |
| GET | `/api/notas-credito` | ADMIN | Notas de crédito emitidas |

La tabla cruzada completa está en
[`docs/endpoints-vs-pantallas.md`](docs/endpoints-vs-pantallas.md).

## 5. Rutas del frontend (React Router)

| Ruta | Módulo | Rol |
| --- | --- | --- |
| `/login` | Inicio de sesión / registro | Público |
| `/dashboard` | Dashboard y métricas | ADMIN |
| `/pos` | Punto de venta | ADMIN, VENDEDOR |
| `/inventario` | Gestión de productos | ADMIN |
| `/clientes` | Directorio de clientes | ADMIN |
| `/reportes` | Reportes SUNAT | ADMIN |
| `/usuarios` | Gestión de usuarios | ADMIN |
| `/auditoria-cajas` | Auditoría de cajas | ADMIN |
| `/apertura` | Apertura de caja | VENDEDOR |
| `/cierre` | Arqueo y cierre | VENDEDOR |
| `/comprobantes` | Consultar comprobantes | ADMIN, VENDEDOR |
| `/devoluciones` | Devoluciones / auditoría | ADMIN, VENDEDOR |
| `/productos` | Catálogo | CLIENTE |
| `/carrito` | Carrito de compras | CLIENTE |
| `/historial` | Historial de compras | CLIENTE, ADMIN |
| `/comprobante` | Boleta / factura | Todos |

`ProtectedRoute` redirige a `/login` sin sesión y al inicio del rol cuando no
hay permisos.

## 6. Ejecución local

### 6.1 Base de datos

Ejecutar `database/script_mysql.sql` completo en MySQL Workbench, DBeaver o
phpMyAdmin. Crea la base `proyecto`, tablas (incluidas `caja`,
`movimiento_caja`, `devolucion`, `devolucion_item` y `nota_credito`), datos de
demo y la vista `historial_compras`.

> Si la base ya existía sin los módulos de caja, ejecutar una sola vez
> `database/migration_caja_devoluciones.sql`.

### 6.2 Backend

```bash
cd backend
mvn spring-boot:run
```

Variables de entorno opcionales:

```text
DB_URL, DB_USERNAME, DB_PASSWORD, JWT_SECRET, APP_CORS_ALLOWED_ORIGIN, PORT
```

API: `http://localhost:8080/api`

### 6.3 Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

SPA: `http://localhost:5173`

### 6.4 Swagger UI / OpenAPI (criterio 6.1)

Con el backend en marcha la documentación interactiva queda disponible sin
autenticación:

| Recurso | URL |
| --- | --- |
| Swagger UI | `http://localhost:8080/swagger-ui/index.html` |
| OpenAPI JSON | `http://localhost:8080/v3/api-docs` |
| OpenAPI YAML | `http://localhost:8080/v3/api-docs.yaml` |

Pasos para probar endpoints protegidos desde Swagger:

1. Ejecutar `POST /api/auth/login` con `{"idCliente":"admin","password":"123456"}`.
2. Copiar el valor de `token` de la respuesta.
3. Pulsar **Authorize** (candado) y pegar el token (sin el prefijo `Bearer`).
4. Ejecutar cualquier endpoint; Swagger agrega el header `Authorization`.

En producción la URL es `https://<URL_BACKEND>/swagger-ui/index.html`.

## 7. Ejecución con Docker

```bash
cp .env.example .env
docker compose up --build
```

| Servicio | URL |
| --- | --- |
| Frontend (Nginx) | http://localhost:8081 |
| Backend | http://localhost:8080/api |
| MySQL | localhost:3308 (mapeado al 3306 interno) |

El frontend usa `VITE_API_URL=/api` y Nginx hace proxy hacia el backend. El
script SQL se monta como inicialización de MySQL (`docker-entrypoint-initdb.d`).

## 8. Pruebas

```bash
cd backend
mvn test      # unitarias + integracion
mvn verify    # empaqueta el WAR y valida todo el ciclo
```

Pruebas unitarias (Mockito, sin contexto Spring):

- `JwtServiceTest`: emisión, validación, tipo de token y revocación.
- `TokenBlacklistServiceTest` (incluida en JwtServiceTest): expiración de entradas.
- `AuthServiceTest`: login de empleado y credenciales inválidas con Mockito.
- `PasswordServiceTest`: BCrypt y compatibilidad con contraseñas planas.

Pruebas de integración end-to-end (`TechZoneApiIntegrationTest`):

- `@SpringBootTest` + `@AutoConfigureMockMvc` + perfil `h2`, con rollback por prueba.
- Login `POST /api/auth/login`, validación del JWT en `/api/auth/me` (200, 401 sin token, 401 con token inválido).
- CRUD de productos: listado, alta, consulta, actualización, baja y 404 posterior.
- Apertura de caja → venta en efectivo → devolución con nota de crédito → stock repuesto → cierre de caja con diferencia 0 → segundo cierre devuelve **409**.
- Seguridad por rol: un `CLIENTE` recibe **403** en `/api/cajas/abrir`, `/api/devoluciones`, `/api/cajas` y `POST /api/productos`.

Matriz manual de casos de prueba:
[`docs/matriz-casos-prueba.md`](docs/matriz-casos-prueba.md).

## 9. CI/CD y despliegue

### 9.1 Pipeline (GitHub Actions)

`.github/workflows/ci.yml` se ejecuta en cada `push` y `pull_request`:

| Job | Comando | Resultado |
| --- | --- | --- |
| `backend` | `mvn -B verify` (JDK 24) | compila, corre unitarias + integración H2 y sube `surefire-reports` |
| `frontend` | `npm ci && npm run build` (Node 24) | publica el artefacto `frontend-dist` |
| `docker` | `docker build` de backend y frontend | valida los Dockerfile en cada push |

### 9.2 URLs públicas de producción

> Completar al desplegar. No se versionan credenciales.

| Servicio | URL pública | Estado |
| --- | --- | --- |
| Backend (API) | `https://<PEGAR_URL_BACKEND>` | pendiente |
| Swagger UI | `https://<PEGAR_URL_BACKEND>/swagger-ui/index.html` | pendiente |
| Frontend (SPA) | `https://<PEGAR_URL_FRONTEND>` | pendiente |
| Repositorio | https://github.com/giticex/Proyecto_web_integrador | activo |

### 9.3 Variables de entorno

| Variable | Servicio | Ejemplo / nota |
| --- | --- | --- |
| `DB_URL` | backend | `jdbc:mysql://host:3306/proyecto?useSSL=true&serverTimezone=UTC` |
| `DB_USERNAME` | backend | usuario MySQL de producción |
| `DB_PASSWORD` | backend | contraseña MySQL (secreto) |
| `JWT_SECRET` | backend | mínimo 32 caracteres (Render lo genera) |
| `APP_CORS_ALLOWED_ORIGIN` | backend | URL exacta del frontend, sin `/` final |
| `PORT` | backend | Render lo inyecta; `application.properties` usa `${PORT:8080}` |
| `VITE_API_URL` | frontend | `https://<URL_BACKEND>/api` |
| `SPRING_PROFILES_ACTIVE` | backend | `mysql` |

### 9.4 Render (`render.yaml`)

- `techzone-api`: runtime Docker (`backend/Dockerfile`), health check en `/v3/api-docs`, perfil `mysql`.
- `techzone-web`: sitio estático con `npm ci && npm run build`, rewrite SPA `/* → /index.html` para evitar 404 al refrescar rutas.

### 9.5 Vercel (`frontend/vercel.json`)

- `framework: vite`, `outputDirectory: dist`, `installCommand: npm ci`.
- Rewrite SPA que excluye `/assets/**` (los archivos con hash se sirven directo) y cabeceras de caché/seguridad.

La guía paso a paso completa está en [`docs/despliegue.md`](docs/despliegue.md).

## 10. Documentación

- [Swagger UI](http://localhost:8080/swagger-ui/index.html) · [OpenAPI JSON](http://localhost:8080/v3/api-docs)
- [Matriz de casos de prueba](docs/matriz-casos-prueba.md)
- [Endpoints vs pantallas](docs/endpoints-vs-pantallas.md)
- [Guía de despliegue](docs/despliegue.md)
- [Capturas por módulo](docs/capturas/README.md)
- [Colección Postman](docs/postman/TechZone-API.postman_collection.json)
- [Entorno Postman](docs/postman/TechZone-Local.postman_environment.json)

## 11. Seguridad implementada (criterio 6.4)

- Filtro JWT propio (`JwtAuthenticationFilter`) sin filtros duplicados legados.
- `SecurityFilterChain` stateless con rutas públicas mínimas.
- Autorización declarativa con `@PreAuthorize` por rol.
- Logout con blacklist en memoria y rotación de refresh tokens.
- Contraseñas BCrypt con migración transparente desde texto plano.
- CORS restringido por variable de entorno.
- Manejo JSON uniforme de 401 y 403.
