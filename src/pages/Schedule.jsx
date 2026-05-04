import { useEffect, useState } from 'react';
import { getSlots } from '../api/agent';
import { format, addDays, startOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';

function weekDays(base) {
  const mon = startOfWeek(base, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

export default function Schedule() {
  const [slots, setSlots]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [weekBase, setWeekBase] = useState(new Date());

  const load = () => {
    setLoading(true);
    getSlots()
      .then(r => setSlots(r.data.results ?? r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const days = weekDays(weekBase);

  const slotsByDate = slots.reduce((acc, s) => {
    acc[s.date] = acc[s.date] || [];
    acc[s.date].push(s);
    return acc;
  }, {});

  if (loading) return (
    <>
      <div className="topbar"><span className="topbar-title">Horario</span></div>
      <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
    </>
  );

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Horario de atención</span>
        <button className="btn btn-outline btn-sm" onClick={load}>↻ Actualizar</button>
      </div>
      <div className="page-body">
        <div className="calendar-nav">
          <button className="btn btn-outline btn-sm" onClick={() => setWeekBase(d => addDays(d, -7))}>‹ Anterior</button>
          <h3>
            {format(days[0], 'd MMM', { locale: es })} – {format(days[6], 'd MMM yyyy', { locale: es })}
          </h3>
          <button className="btn btn-outline btn-sm" onClick={() => setWeekBase(d => addDays(d, 7))}>Siguiente ›</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10 }}>
          {days.map(day => {
            const key = format(day, 'yyyy-MM-dd');
            const daySlots = slotsByDate[key] || [];
            const isToday = key === format(new Date(), 'yyyy-MM-dd');
            return (
              <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{
                  padding: '8px 10px', textAlign: 'center', borderRadius: 8,
                  background: isToday ? 'var(--primary)' : 'var(--gray-100)',
                  color: isToday ? '#fff' : 'var(--gray-700)',
                  fontWeight: 600, fontSize: '.8rem',
                }}>
                  <div style={{ textTransform: 'uppercase', fontSize: '.7rem', opacity: .8 }}>
                    {format(day, 'EEE', { locale: es })}
                  </div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{format(day, 'd')}</div>
                </div>

                {daySlots.length === 0 ? (
                  <div style={{ fontSize: '.75rem', color: 'var(--gray-400)', textAlign: 'center', padding: '8px 0' }}>
                    Sin slots
                  </div>
                ) : (
                  daySlots.map(s => {
                    const pct = s.max_orders > 0 ? (s.current_orders / s.max_orders) : 0;
                    const full = s.current_orders >= s.max_orders;
                    const barCls = pct >= 1 ? 'high' : pct >= 0.7 ? 'med' : 'low';
                    return (
                      <div key={s.id} className={`slot-card ${full ? 'full' : 'available'}`}>
                        <div className="slot-time">{s.start_time.slice(0,5)}<span style={{ fontSize: '.7rem', fontWeight: 400, color: 'var(--gray-400)' }}> – {s.end_time.slice(0,5)}</span></div>
                        <div className="slot-bar-wrap">
                          <div className={`slot-bar ${barCls}`} style={{ width: `${Math.round(pct * 100)}%` }} />
                        </div>
                        <div className="slot-counts">{s.current_orders} / {s.max_orders} citas {full && '· Lleno'}</div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>

        {/* List view */}
        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-header"><h3>Todos los slots ({slots.length})</h3></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Fecha</th><th>Inicio</th><th>Fin</th><th>Citas</th><th>Disponibles</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {slots.map(s => {
                  const full = s.current_orders >= s.max_orders;
                  const pct  = s.max_orders > 0 ? s.current_orders / s.max_orders : 0;
                  return (
                    <tr key={s.id}>
                      <td>#{s.id}</td>
                      <td>{s.date}</td>
                      <td>{s.start_time.slice(0,5)}</td>
                      <td>{s.end_time.slice(0,5)}</td>
                      <td>{s.current_orders} / {s.max_orders}</td>
                      <td>{s.max_orders - s.current_orders}</td>
                      <td>
                        <span className={`badge ${full ? 'badge-red' : pct >= .7 ? 'badge-yellow' : 'badge-green'}`}>
                          {full ? 'Lleno' : pct >= .7 ? 'Casi lleno' : 'Disponible'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
