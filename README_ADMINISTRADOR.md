# TechZone — actualización del administrador

## Iniciar en Windows con la base existente

1. Cerrar los procesos de frontend y backend anteriores y descomprimir en una carpeta nueva.
2. Mantener MySQL iniciado. **No ejecutar `database/script_mysql.sql` sobre una base que contiene datos:** ese archivo recrea tablas. Si faltaba la columna `rol` o las cuentas de prueba tienen rol incorrecto, ejecutar solamente `database/migration_add_rol_usuario.sql` en MySQL Workbench. Es una migración no destructiva que puede repetirse.
3. Confirmar usuario, contraseña y puerto de MySQL en `backend/src/main/resources/application.properties`. Se conserva la configuración original `localhost:3306/proyecto`, `root/root`; ajustarla a tu instalación.
4. En una terminal PowerShell, dentro de la carpeta del proyecto: `cd backend` y `mvn spring-boot:run`. Requiere JDK 24 o superior compatible con el POM original y Maven. Esperar que se inicie el puerto 8080.
5. En otra terminal: `cd frontend`, `npm ci`, `npm run dev`. Se recomienda Node 22.13+ para las versiones de Vite incluidas. Abrir `http://localhost:5173` (usar localhost, no mezclarlo con 127.0.0.1). Cerrar sesión antigua e ingresar nuevamente.
6. Cuenta de prueba del script original: `admin` / `123456`; vendedor precargado: `luisg` / `123456`. Estas contraseñas solo aplican si no se modificaron en tu base. No usar las cuentas de prueba en producción.

## Qué cambió

- Menú administrativo sin POS, apertura ni cierre operativo. El POS permanece en el rol vendedor. El backend rechaza registros REST de ventas desde sesión ADMIN, protege escrituras del catálogo y gestión de vendedores; se ajustó también el enlace JSF de POS. No constituye una auditoría completa de seguridad.
- Centro de control: indicadores de ventas, clientes, catálogo, stock, ingresos por fecha, productos vendidos y medios de pago. Los indicadores de ventas se ajustan al filtro; los de inventario y directorio representan el estado actual.
- Historial de ventas y facturas/boletas: filtros por fecha, texto, tipo y medio de pago, detalle de productos y tributos, consulta imprimible sin datos demostrativos, y CSV. Se muestra el responsable registrado. En adelante las ventas POS se atribuyen al vendedor autenticado; las ventas web conservan la asignación original. No se reconstruyen responsables de registros antiguos.
- Inventario: se conserva crear/editar/eliminar, con indicadores de stock, distribución, historial de salidas por ventas y cambios de catálogo locales desde esta versión.
- Clientes: frecuencia, total comprado, última compra e historial por cliente.
- Auditoría de cajas: historial, filtros y detalle de diferencias y medios de pago. Devoluciones: historial, notas e ítems con motivos. Ambos usan el almacenamiento local existente; no se presentan como datos centralizados ni se aplican devoluciones reales al stock o caja.
- Reportes tributarios: ventas, base imponible e IGV del período según los datos de la API; no hay integración certificada con SUNAT.
- Usuarios: listado y registro de vendedores existente, búsqueda, indicadores e historial local de altas sin contraseña.

## Alcance y prueba

Ventas, clientes, productos y vendedores se consultan mediante la API original de Spring/MySQL. Cierres, notas de crédito y registros de cambios administrativos son locales por navegador. No se inventan registros históricos faltantes. No borrar datos del navegador si se requiere conservarlos. Se eliminó el límite original de 50 registros locales de cajas/notas para los nuevos registros; registros ya descartados no se recuperan.

Comprobación recomendada: iniciar sesión como admin, comprobar el menú sin POS, abrir cada sección, filtrar ventas, revisar un comprobante real, exportar un CSV, crear/editar un producto de prueba y comprobar su historial. Registrar un vendedor de prueba y verificar el alta. Cerrar sesión, iniciar como vendedor y comprobar que POS sigue disponible. Generar un cierre o nota de prueba en el mismo navegador y verificar su aparición en las auditorías del administrador. La verificación de compilación/ejecución integral con MySQL queda pendiente en el equipo local.
