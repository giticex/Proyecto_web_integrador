import { BarChart3, Boxes, FileText, KeyRound, Landmark, ReceiptText, RotateCcw, Users } from 'lucide-react';
import SidebarMenu from './SidebarMenu';

/**
 * Menu del rol ADMIN / SUPER_ADMIN: gestion y auditoria unicamente.
 * El Punto de Venta es operacion exclusiva del VENDEDOR (trazabilidad de caja).
 */
export const CATEGORIAS_ADMIN = [
  {
    titulo: 'General',
    items: [{ id: 'dashboard', texto: 'Dashboard & Métricas', icono: BarChart3 }]
  },
  {
    titulo: 'Inventario & Clientes',
    items: [
      { id: 'inventario', texto: 'Gestión de Productos', icono: Boxes },
      { id: 'clientes', texto: 'Directorio de Clientes', icono: Users }
    ]
  },
  {
    titulo: 'Fiscal & Control',
    items: [
      { id: 'comprobantes', texto: 'Comprobantes y Notas de Crédito', icono: ReceiptText },
      { id: 'comprobante', texto: 'Facturas y Boletas', icono: FileText },
      { id: 'auditoriacajas', texto: 'Auditoría de Cajas', icono: Landmark },
      { id: 'devoluciones', texto: 'Gestión de Devoluciones', icono: RotateCcw },
      { id: 'reportes', texto: 'Reportes SUNAT', icono: FileText }
    ]
  },
  {
    titulo: 'Seguridad',
    items: [{ id: 'usuarios', texto: 'Gestión de Usuarios', icono: KeyRound }]
  }
];

export default function SidebarAdmin() {
  return <SidebarMenu categorias={CATEGORIAS_ADMIN} />;
}
