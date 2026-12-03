import { FileCheck2, LogOut, Package, ShoppingCart, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import SidebarAdmin from './SidebarAdmin';
import SidebarVendedor from './SidebarVendedor';
import SidebarMenu from './SidebarMenu';

export default function Navbar() {
  const { sesion, esAdmin, esVendedor, carrito, cerrarSesion } = useApp();
  const navigate = useNavigate();

  const cantidadTotalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  const categoriasCliente = [
    {
      titulo: 'Mi cuenta',
      items: [
        { id: 'productos', texto: 'Catálogo de Compras', icono: Package },
        {
          id: 'carrito',
          texto: 'Mi Carrito',
          icono: ShoppingCart,
          badge: cantidadTotalItems > 0 ? cantidadTotalItems : null
        },
        { id: 'historial', texto: 'Mis Comprobantes', icono: FileCheck2 }
      ]
    }
  ];

  async function salir() {
    await cerrarSesion();
    navigate('/login', { replace: true });
  }

  return (
    <aside className="sidebar no-print">
      <div className="logoHeaderContainer">
        <div className="navbarLogoBox">
          <img
            src="/logo.png"
            alt="TechZone - Tienda Virtual & Sistemas"
            className="navbarLogoImg"
            draggable={false}
          />
        </div>
        <div className="navbarRolBadgeBox">
          <span className="navbarRolBadge">{esAdmin ? 'MODO ADMINISTRADOR' : esVendedor ? 'MODO VENDEDOR' : 'TIENDA & FACTURACIÓN'}</span>
        </div>
      </div>

      {esAdmin ? (
        <SidebarAdmin />
      ) : esVendedor ? (
        <SidebarVendedor />
      ) : (
        <SidebarMenu categorias={categoriasCliente} />
      )}

      <div className="usuarioBox">
        <div className="usuarioInfoFila">
          <div className="usuarioAvatar">
            <UserRound size={18} />
          </div>
          <div className="usuarioNombres">
            <strong>{sesion?.nombre} {sesion?.apellido}</strong>
            <span className="usuarioRolBadge">
              {sesion?.rol === 'ADMIN' || sesion?.rol === 'SUPER_ADMIN' ? 'Administrador General' : sesion?.rol === 'VENDEDOR' ? 'Vendedor' : 'Cliente'}
            </span>
          </div>
        </div>

        <button className="btnSalir" onClick={salir}>
          <LogOut size={16} /> Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
