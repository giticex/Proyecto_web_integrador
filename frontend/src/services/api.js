const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

async function request(endpoint, options = {}) {
  const config = {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  };

  const response = await fetch(`${API_URL}${endpoint}`, config);
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {
    if (response.ok) throw new Error("El servidor devolvió una respuesta inesperada.");
  }

  if (!response.ok) {
    const mensaje = data?.mensaje || data?.message || 'Ocurrió un error en la petición';
    throw new Error(mensaje);
  }

  return data;
}

export const authService = {
  login: (credenciales) => request('/auth/login', { method: 'POST', body: JSON.stringify(credenciales) }),
  logout: () => request('/auth/logout', { method: 'POST' })
};

export const productoService = {
  listar: () => request('/productos'),
  crear: (producto) => request('/productos', { method: 'POST', body: JSON.stringify(producto) }),
  actualizar: (id, producto) => request(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(producto) }),
  eliminar: (id) => request(`/productos/${id}`, { method: 'DELETE' })
};

export const clienteService = {
  registrar: (cliente) => request('/clientes/registro', { method: 'POST', body: JSON.stringify(cliente) }),
  login: (credenciales) => request('/clientes/login', { method: 'POST', body: JSON.stringify(credenciales) }),
  listar: () => request('/clientes')
};

export const ventaService = {
  listar: () => request('/ventas'),
  registrar: (venta) => request('/ventas', { method: 'POST', body: JSON.stringify(venta) }),
  buscar: (idVenta) => request(`/ventas/${idVenta}`),
  historialCliente: (idCliente) => request(`/ventas/cliente/${idCliente}`)
};

export const dashboardService = {
  obtener: () => request('/dashboard')
};

export const catalogoService = {
  tiposDocumento: () => request('/catalogos/tipos-documento'),
  mediosPago: () => request('/catalogos/medios-pago')
};

export const vendedorService = {
  listar: () => request('/vendedores'),
  crear: (vendedor) => request('/vendedores', { method: 'POST', body: JSON.stringify(vendedor) })
};
