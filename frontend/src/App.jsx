import AdminOverview from './pages/Admin/AdminOverview';
import AdminInventory from './pages/Admin/AdminInventory';
import AdminClientes from './pages/Admin/AdminClientes';
import AdminVentas, { VentaDetalle } from './pages/Admin/AdminVentas';
import AdminAudits from './pages/Admin/AdminAudits';
import AdminUsers from './pages/Admin/AdminUsers';
import './pages/Admin/admin.css';
import { useEffect, useState } from 'react';
import { Menu as MenuIcon, X } from 'lucide-react';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Productos from './pages/Productos';
import Carrito from './pages/Carrito';
import Historial from './pages/Historial';
import Comprobante from './pages/Comprobante';
import PuntoVenta from './pages/Vendedor/PuntoVenta';
import AperturaCaja from './pages/Vendedor/AperturaCaja';
import CierreCaja from './pages/Vendedor/CierreCaja';
import Devoluciones from './pages/Vendedor/Devoluciones';
import ConsultarComprobantes from './pages/Vendedor/ConsultarComprobantes';
import { useApp } from './context/AppContext';
import { obtenerCaja } from './utils/caja';

export default function App() {
  const { sesion, esAdmin, esVendedor } = useApp();
  const [vista, setVista] = useState('login');
  const [ventaGenerada, setVentaGenerada] = useState(null);
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    setVentaGenerada(null);
    setMenuAbierto(false);
    if (!sesion) {
      setVista('login');
      return;
    }
    setVista(esAdmin ? 'dashboard' : esVendedor ? (obtenerCaja() ? 'puntoventa' : 'apertura') : 'productos');
  }, [sesion, esAdmin, esVendedor]);

  function cambiarVista(nuevaVista) {
    if (!sesion) {
      setVista('login');
      return;
    }
    const allowed = esAdmin ? ['dashboard','historial','reportes','inventario','clientes','devoluciones','comprobantes','usuarios','auditoriacajas','comprobante'] : esVendedor ? ['puntoventa','apertura','cierre','devoluciones','comprobantes','comprobante'] : ['productos','carrito','historial','comprobante'];
    if (!allowed.includes(nuevaVista)) return;
    setVista(nuevaVista);
    setMenuAbierto(false);
  }

  function renderVista() {
    if (!sesion || vista === 'login') return <Login />;
    if (esAdmin) {
      switch(vista) {
        case 'historial': return <AdminVentas key="ventas" mode="ventas" />;
        case 'comprobantes': return <AdminVentas key="comprobantes" mode="comprobantes" />;
        case 'reportes': return <AdminVentas key="reportes" mode="reportes" />;
        case 'inventario': return <AdminInventory />;
        case 'clientes': return <AdminClientes />;
        case 'auditoriacajas': return <AdminAudits key="cajas" mode="cajas" />;
        case 'devoluciones': return <AdminAudits key="devoluciones" mode="devoluciones" />;
        case 'usuarios': return <AdminUsers />;
        case 'comprobante': return ventaGenerada ? <VentaDetalle venta={ventaGenerada} onBack={()=>cambiarVista('comprobantes')}/> : <AdminVentas key="comprobantes" mode="comprobantes"/>;
        default: return <AdminOverview setVista={cambiarVista}/>;
      }
    }
    if (esVendedor) {
      switch(vista) {
        case 'apertura': return <AperturaCaja setVista={cambiarVista}/>;
        case 'cierre': return <CierreCaja setVista={cambiarVista}/>;
        case 'devoluciones': return <Devoluciones setVista={cambiarVista}/>;
        case 'comprobantes': return <ConsultarComprobantes setVista={cambiarVista} setVentaGenerada={setVentaGenerada}/>;
        case 'comprobante': return <Comprobante venta={ventaGenerada} setVista={cambiarVista}/>;
        default: return <PuntoVenta setVista={cambiarVista} setVentaGenerada={setVentaGenerada}/>;
      }
    }
    switch(vista) {
      case 'carrito': return <Carrito setVista={cambiarVista} setVentaGenerada={setVentaGenerada}/>;
      case 'historial': return <Historial setVista={cambiarVista} setVentaGenerada={setVentaGenerada}/>;
      case 'comprobante': return <Comprobante venta={ventaGenerada} setVista={cambiarVista}/>;
      default: return <Productos/>;
    }
  }

  if (!sesion) {
    return <Login />;
  }

  return (
    <div className={`appLayout ${menuAbierto ? 'menuAbierto' : ''}`}>
      <header className="mobileTopbar no-print">
        <button
          type="button"
          className="mobileMenuBoton"
          onClick={() => setMenuAbierto((abierto) => !abierto)}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
        >
          {menuAbierto ? <X size={22} /> : <MenuIcon size={22} />}
        </button>
        <span className="mobileLogo">
          Tech<span>Zone</span>
        </span>
      </header>
      <Navbar vista={vista} setVista={cambiarVista} />
      {menuAbierto && (
        <div
          className="sidebarOverlay no-print"
          onClick={() => setMenuAbierto(false)}
          aria-hidden="true"
        />
      )}
      <main className="contenido">
        {renderVista()}
      </main>
    </div>
  );
}
