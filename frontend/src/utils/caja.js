/**
 * Utilidades de presentacion para los modulos de Caja, Devoluciones y Notas de
 * Credito. No hay persistencia local: todo el estado del turno vive en MySQL y
 * se consulta a traves de la API REST (cajaService / devolucionService).
 */

export const soles = (valor) => `S/ ${Number(valor || 0).toFixed(2)}`;

export const fechaHora = (valor) =>
  valor ? new Date(valor).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/** Clasifica el medio de pago que devuelve la API para el arqueo por canal. */
export function clasificarMedio(descripcion) {
  const d = (descripcion || '').toLowerCase();
  if (d.includes('efectivo')) return 'efectivo';
  if (d.includes('tarjeta') || d.includes('visa') || d.includes('mastercard') || d.includes('american')) {
    return 'tarjeta';
  }
  if (d.includes('yape') || d.includes('plin') || d.includes('transferencia') || d.includes('dep')) {
    return 'transferencia';
  }
  return 'otros';
}

/**
 * Traduce un ApiError a un mensaje claro para el usuario, respetando el mensaje
 * de negocio del backend y diferenciando 400, 403 y 409.
 */
export function mensajeErrorCaja(error) {
  const detalle = error?.data?.mensaje || error?.data?.message;
  if (error?.status === 403) {
    return detalle || 'No tienes permisos para realizar esta operación.';
  }
  if (error?.status === 409) {
    return detalle || 'La operación entra en conflicto con datos existentes.';
  }
  if (error?.status === 401) {
    return 'Tu sesión expiró. Inicia sesión nuevamente.';
  }
  if (error?.status === 0 || error?.status === 408) {
    return 'No se pudo conectar con el servidor. Verifica que el backend esté en línea.';
  }
  return detalle || error?.message || 'Ocurrió un error inesperado.';
}
