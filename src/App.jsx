import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { clearAuthTokens, isAuthenticated } from './api/client';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import Schedule from './pages/Schedule';
import Orders from './pages/Orders';
import Catalog from './pages/Catalog';
import Zones from './pages/Zones';
import Sectors from './pages/Sectors';
import AgentBehavior from './pages/AgentBehavior';
import Login from './pages/Login';
import SystemConfig from './pages/SystemConfig';

function ProtectedApp({ onLogout }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout onLogout={onLogout}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/chat/:id" element={<Chat />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/zones" element={<Zones />} />
        <Route path="/sectors" element={<Sectors />} />
        <Route path="/agent-behavior" element={<AgentBehavior />} />
        <Route path="/system-config" element={<SystemConfig />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  const [, setAuthVersion] = useState(0);

  function handleLogin() {
    setAuthVersion(version => version + 1);
  }

  function handleLogout() {
    clearAuthTokens();
    setAuthVersion(version => version + 1);
  }

  return (
    <Routes>
      <Route path="/login" element={<Login onLogin={handleLogin} />} />
      <Route path="/*" element={<ProtectedApp onLogout={handleLogout} />} />
    </Routes>
  );
}
