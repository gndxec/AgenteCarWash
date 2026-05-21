import { NavLink, useNavigate } from 'react-router-dom';

const NAV = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/chat',      icon: '💬', label: 'Conversaciones' },
  { to: '/orders',    icon: '🧾', label: 'Pedidos' },
  { to: '/schedule',  icon: '📅', label: 'Horario' },
  { to: '/catalog',   icon: '🚗', label: 'Catálogo' },
  { to: '/zones',     icon: '📍', label: 'Zonas' },
  { to: '/sectors',   icon: '📌', label: 'Sectores' },
  { to: '/agent-behavior', icon: '⚙️', label: 'Agente' },
  { to: '/system-config', icon: '🛠️', label: 'Parámetros' },
];

export default function Layout({ children, onLogout }) {
  const navigate = useNavigate();

  function handleLogout() {
    onLogout?.();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>&#129302;Agente </h2>
          <h2>Develop by HAWE</h2>
          <span>Version 1.0.1</span>
        </div>
        <nav className="sidebar-nav">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
            >
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="btn btn-outline logout-button" onClick={handleLogout}>Cerrar sesión</button>
        </div>
      </aside>
      <div className="main-content">{children}</div>
    </div>
  );
}
