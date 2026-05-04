import { NavLink } from 'react-router-dom';

const NAV = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/chat',      icon: '💬', label: 'Conversaciones' },
  { to: '/orders',    icon: '🧾', label: 'Pedidos' },
  { to: '/schedule',  icon: '📅', label: 'Horario' },
  { to: '/catalog',   icon: '🚗', label: 'Catálogo' },
  { to: '/task',   icon: '📝', label: 'Tareas' },
];

export default function Layout({ children }) {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>🚗 Agente</h2>
          <span>Panel de gestion</span>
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
      </aside>
      <div className="main-content">{children}</div>
    </div>
  );
}
