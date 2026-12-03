# Registro de entrega — TechZone

Este documento cierra la integración de los módulos de **Caja, Devoluciones y
Notas de Crédito** en la rama `main` y deja trazabilidad de los criterios
6.1, 6.3, 6.4, 6.5, 7.1, 7.2 y 7.3 de la rúbrica.

## 1. Alcance integrado

| Área | Estado |
| --- | --- |
| Backend Spring Boot (REST, sin JSF) | ✅ |
| OpenAPI 3 + Swagger UI (`/swagger-ui/index.html`) | ✅ |
| Pruebas unitarias + integración MockMvc (H2) | ✅ 15 tests |
| Frontend React conectado a la API real (sin `localStorage` en caja) | ✅ |
| CI con GitHub Actions (backend + frontend + Docker) | ✅ |
| Configuración de despliegue (Render / Vercel) | ✅ |

## 2. Módulos funcionales

- **Caja:** apertura con fondo inicial, caja activa, cierre con arqueo,
  diferencia y auditoría global por ADMIN.
- **Devoluciones:** validación contra el detalle de la venta, reingreso de
  stock, egreso automático en caja si el pago fue en efectivo.
- **Notas de crédito:** emisión automática con serie/correlativo SUNAT,
  consulta por cliente (`/mias`), por venta y global.
- **Ventas:** serie y correlativo persistidos (`uk_venta_serie_correlativo`),
  numeración portable entre MySQL y H2.

## 3. Segregación de funciones (criterio 6.4)

| Acción | VENDEDOR | ADMIN / SUPER_ADMIN | CLIENTE |
| --- | --- | --- | --- |
| Abrir/cerrar caja | ✅ | ❌ | ❌ |
| Registrar venta (POS) | ✅ | ❌ (403) | ✅ (catálogo) |
| Registrar devolución | ✅ | ✅ | ❌ |
| Auditoría de cajas | ❌ | ✅ | ❌ |
| Consultar notas de crédito | propias | global | propias |

## 4. Comandos de verificación ejecutados

```bash
cd backend  && mvn -B verify     # 15 tests, BUILD SUCCESS
cd frontend && npm ci && npm run build   # EXIT 0
```

## 5. Endpoints principales

```text
POST   /api/auth/login
GET    /api/ventas                         (ADMIN, SUPER_ADMIN, VENDEDOR)
POST   /api/ventas                         (VENDEDOR, CLIENTE)
POST   /api/cajas/abrir                    (VENDEDOR, ADMIN, SUPER_ADMIN)
POST   /api/cajas/{id}/cerrar              (VENDEDOR, ADMIN, SUPER_ADMIN)
GET    /api/cajas/activa                   (VENDEDOR, ADMIN, SUPER_ADMIN)
GET    /api/cajas                          (ADMIN, SUPER_ADMIN)
POST   /api/devoluciones                   (VENDEDOR, ADMIN, SUPER_ADMIN)
GET    /api/devoluciones                   (ADMIN, SUPER_ADMIN)
GET    /api/notas-credito                  (ADMIN, SUPER_ADMIN, VENDEDOR filtrado)
GET    /api/notas-credito/mias             (CLIENTE)
```

## 6. URLs públicas

| Servicio | URL |
| --- | --- |
| Backend | `https://<PEGAR_URL_BACKEND>` |
| Swagger UI | `https://<PEGAR_URL_BACKEND>/swagger-ui/index.html` |
| Frontend | `https://<PEGAR_URL_FRONTEND>` |

## 7. Nota sobre ramas

La rama `mejora-administrador` fue creada sobre una base anterior a esta
integración y elimina servicios vigentes (`DevolucionService`,
`NotaCreditoService`, partes de `api.js`). **No debe mergearse directamente
sobre `main`**: requiere rebase sobre `develop` antes de abrir su PR.

## 8. Migración de base de datos

Bases existentes sin los módulos de caja deben ejecutar una sola vez:

```sql
source database/migration_caja_devoluciones.sql;
```
