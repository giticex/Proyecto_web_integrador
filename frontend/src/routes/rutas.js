/** Mapa unico de identificadores historicos de vista -> ruta URL. */
export const RUTAS = {
  login: '/login',
  dashboard: '/dashboard',
  productos: '/productos',
  carrito: '/carrito',
  historial: '/historial',
  comprobante: '/comprobante',
  reportes: '/reportes',
  inventario: '/inventario',
  clientes: '/clientes',
  puntoventa: '/pos',
  apertura: '/apertura',
  cierre: '/cierre',
  devoluciones: '/devoluciones',
  comprobantes: '/comprobantes',
  usuarios: '/usuarios',
  auditoriacajas: '/auditoria-cajas'
};

/**
 * El vendedor inicia en Apertura de Caja: esa pantalla consulta
 * GET /api/cajas/activa y, si ya tiene un turno abierto, ofrece continuar en el
 * POS. Asi la navegacion depende de MySQL y no de una copia en localStorage.
 */
export function rutaInicio(sesion) {
  if (!sesion) return RUTAS.login;
  if (sesion.rol === 'ADMIN' || sesion.rol === 'SUPER_ADMIN') return RUTAS.dashboard;
  if (sesion.rol === 'VENDEDOR') return RUTAS.apertura;
  return RUTAS.productos;
}
