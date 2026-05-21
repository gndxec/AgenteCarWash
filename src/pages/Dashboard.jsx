import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getConversations, getSlots } from '../api/agent';
import { asList } from '../api/lists';
import StateBadge from '../components/StateBadge';

export default function Dashboard() {
  const [convs, setConvs]   = useState([]);
  const [slots, setSlots]   = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getConversations(), getSlots()])
      .then(([c, s]) => {
        setConvs(asList(c.data));
        setSlots(asList(s.data));
      })
      .finally(() => setLoading(false));
  }, []);

  const conversationList = asList(convs);
  const slotList = asList(slots);
  const total     = conversationList.length;
  const active    = conversationList.filter(c => !['completed','no_coverage','no_interest'].includes(c.state)).length;
  const completed = conversationList.filter(c => c.state === 'completed').length;
  const slotsAvail = slotList.filter(s => s.current_orders < s.max_orders).length;

  if (loading) return (
    <>
      <div className="topbar"><span className="topbar-title">Dashboard</span></div>
      <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
    </>
  );

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Dashboard</span>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/chat')}>
          + Nueva conversación
        </button>
      </div>
      <div className="page-body">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">💬</div>
            <div><div className="stat-value">{total}</div><div className="stat-label">Conversaciones totales</div></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon yellow">⚡</div>
            <div><div className="stat-value">{active}</div><div className="stat-label">Conversaciones activas</div></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">✅</div>
            <div><div className="stat-value">{completed}</div><div className="stat-label">Completadas</div></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blue">📅</div>
            <div><div className="stat-value">{slotsAvail}</div><div className="stat-label">Slots disponibles</div></div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {/* Últimas conversaciones */}
          <div className="card">
            <div className="card-header">
              <h3>Últimas conversaciones</h3>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/chat')}>Ver todas</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Dirección</th><th>Estado</th><th>Interés</th>
                  </tr>
                </thead>
                <tbody>
                  {conversationList.slice(0, 8).map(c => (
                    <tr key={c.id} className="clickable-row" onClick={() => navigate(`/chat/${c.id}`)}>
                      <td><strong>#{c.id}</strong></td>
                      <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.prospect?.address || <span style={{ color: 'var(--gray-400)' }}>—</span>}
                      </td>
                      <td><StateBadge state={c.state} /></td>
                      <td>
                        <span className={`badge ${c.interest_level === 'high' ? 'badge-green' : c.interest_level === 'medium' ? 'badge-yellow' : 'badge-gray'}`}>
                          {c.interest_level}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {conversationList.length === 0 && (
                    <tr><td colSpan={4} className="empty-state"><p>Sin conversaciones aún</p></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Próximas citas */}
          <div className="card">
            <div className="card-header">
              <h3>Slots de hoy / mañana</h3>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/schedule')}>Ver horario</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Fecha</th><th>Hora</th><th>Ocupación</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  {slotList.slice(0, 8).map(s => {
                    const pct = Math.round((s.current_orders / s.max_orders) * 100);
                    return (
                      <tr key={s.id}>
                        <td>{s.date}</td>
                        <td>{s.start_time.slice(0,5)} – {s.end_time.slice(0,5)}</td>
                        <td>{s.current_orders}/{s.max_orders}</td>
                        <td>
                          <span className={`badge ${s.current_orders >= s.max_orders ? 'badge-red' : pct >= 70 ? 'badge-yellow' : 'badge-green'}`}>
                            {s.current_orders >= s.max_orders ? 'Lleno' : pct >= 70 ? 'Casi lleno' : 'Disponible'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {slotList.length === 0 && (
                    <tr><td colSpan={4} className="empty-state"><p>Sin slots generados</p></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
