import { BarChart3, Boxes, FileText, KeyRound, Landmark, ReceiptText, RotateCcw, History, Users } from 'lucide-react';
import SidebarMenu from './SidebarMenu';

export const CATEGORIAS_ADMIN = [
  {
    titulo: 'General',
    items: [
      { id: 'dashboard', texto: 'Dashboard & Métricas', icono: BarChart3 },
      { id: 'historial', texto: 'Historial de Ventas', icono: History }
    ]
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
      { id: 'comprobantes', texto: 'Facturas y Boletas', icono: ReceiptText },
      { id: 'auditoriacajas', texto: 'Auditoría de Cajas', icono: Landmark },
      { id: 'devoluciones', texto: 'Auditoría de Devoluciones', icono: RotateCcw },
      { id: 'reportes', texto: 'Reportes Tributarios', icono: FileText }
    ]
  },
  {
    titulo: 'Seguridad',
    items: [{ id: 'usuarios', texto: 'Gestión de Usuarios', icono: KeyRound }]
  }
];

export default function SidebarAdmin({ vista, setVista }) {
  return <SidebarMenu categorias={CATEGORIAS_ADMIN} vista={vista} setVista={setVista} />;
}
