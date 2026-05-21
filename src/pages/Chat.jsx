import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getConversations, getConversation, createConversation,
  sendMessage, sendManualReply, uploadVoucher,
} from '../api/agent';
import { asList } from '../api/lists';
import StateBadge from '../components/StateBadge';

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
}
function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
function minutesSince(iso) {
  if (!iso) return null;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}
function elapsedLabel(iso) {
  const mins = minutesSince(iso);
  if (mins === null) return '—';
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest ? `hace ${hours}h ${rest}m` : `hace ${hours}h`;
}

// Renderiza **negrita** y saltos de línea
function renderMessage(text) {
  return text.split('\n').map((line, li) => (
    <span key={li}>
      {li > 0 && <br />}
      {line.split(/\*\*(.*?)\*\*/g).map((part, i) =>
        i % 2 === 1 ? <strong key={i}>{part}</strong> : part
      )}
    </span>
  ));
}

export default function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [convs, setConvs]           = useState([]);
  const [active, setActive]         = useState(null);
  const [input, setInput]           = useState('');
  const [sending, setSending]       = useState(false);
  const [loadingConv, setLoadingConv] = useState(false);
  const [voucherFile, setVoucherFile] = useState(null);
  const [voucherSending, setVoucherSending] = useState(false);
  const [alert, setAlert]           = useState(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [newName, setNewName]       = useState('');
  const [newPhone, setNewPhone]     = useState('');
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(() => {
    getConversations().then(r => setConvs(asList(r.data)));
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  useEffect(() => {
    if (id) {
      setLoadingConv(true);
      getConversation(id)
        .then(r => setActive(r.data))
        .catch(() => navigate('/chat'))
        .finally(() => setLoadingConv(false));
    }
  }, [id, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages]);

  const handleSelectConv = (conv) => {
    navigate(`/chat/${conv.id}`);
  };

  const handleNewConversation = async () => {
    const data = {};
    if (newName.trim())  data.name  = newName.trim();
    if (newPhone.trim()) data.phone = newPhone.trim();
    try {
      const r = await createConversation(data);
      setCreatingNew(false);
      setNewName(''); setNewPhone('');
      loadConversations();
      navigate(`/chat/${r.data.id}`);
    } catch {
      setAlert({ type: 'danger', msg: 'Error al crear conversación' });
    }
  };

  const handleSend = async (mode = 'agent') => {
    if (!input.trim() || !active || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    setActive(prev => ({
        ...prev,
        messages: [
          ...asList(prev.messages),
          {
            id: Date.now(),
            role: mode === 'human' ? 'assistant' : 'user',
            content: mode === 'human' ? `[Humano] ${text}` : text,
            created_at: new Date().toISOString(),
          },
        ],
      }));
    try {
      const r = mode === 'human'
        ? await sendManualReply(active.id, text)
        : await sendMessage(active.id, text);
      const reply = r.data.message;
      const newState = r.data.state;
      if (mode === 'agent') {
        setActive(prev => ({
          ...prev,
          state: newState,
          messages: [
            ...asList(prev.messages),
            { id: Date.now() + 1, role: 'assistant', content: reply, created_at: new Date().toISOString() },
          ],
        }));
      } else {
        setAlert({
          type: r.data.sent_to_whatsapp ? 'success' : 'danger',
          msg: r.data.sent_to_whatsapp
            ? 'Respuesta humana enviada por WhatsApp.'
            : 'Respuesta registrada, pero no pudo enviarse por WhatsApp.',
        });
      }
      loadConversations();
    } catch (e) {
      setAlert({ type: 'danger', msg: 'Error al enviar mensaje' });
    } finally {
      setSending(false);
    }
  };

  const handleVoucherUpload = async () => {
    if (!voucherFile || !active) return;
    setVoucherSending(true);
    try {
      const r = await uploadVoucher(active.id, voucherFile);
      setAlert({ type: 'success', msg: r.data.message || 'Comprobante enviado correctamente' });
      setVoucherFile(null);
      // Refresh conversation
      const updated = await getConversation(active.id);
      setActive(updated.data);
      loadConversations();
    } catch {
      setAlert({ type: 'danger', msg: 'Error al subir comprobante' });
    } finally {
      setVoucherSending(false);
    }
  };

  const needsVoucher = active && ['slot_reserved', 'payment_pending'].includes(active.state);
  const isCompleted  = active?.state === 'completed';
  const conversationList = asList(convs);
  const messageList = asList(active?.messages);
  const activeElapsedMinutes = minutesSince(active?.updated_at);
  const reminderDue = active && active.state !== 'completed' && activeElapsedMinutes !== null && activeElapsedMinutes >= 5;

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Conversaciones</span>
        <button className="btn btn-primary btn-sm" onClick={() => setCreatingNew(true)}>
          + Nueva conversación
        </button>
      </div>
      <div className="page-body" style={{ padding: '12px 24px', height: 'calc(100vh - 60px)', overflow: 'hidden' }}>
        {alert && (
          <div className={`alert alert-${alert.type}`} style={{ position: 'absolute', top: 72, right: 24, zIndex: 200, maxWidth: 360 }}>
            {alert.msg}
            <button style={{ marginLeft: 12, background: 'none', border: 'none', fontWeight: 700 }} onClick={() => setAlert(null)}>×</button>
          </div>
        )}

        {/* New conversation modal */}
        {creatingNew && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="card" style={{ width: 360, padding: 24 }}>
              <h3 style={{ marginBottom: 16 }}>Nueva conversación</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  style={{ border: '1px solid var(--gray-300)', borderRadius: 8, padding: '8px 12px', fontSize: '.875rem' }}
                  placeholder="Nombre del cliente (opcional)"
                  value={newName} onChange={e => setNewName(e.target.value)}
                />
                <input
                  style={{ border: '1px solid var(--gray-300)', borderRadius: 8, padding: '8px 12px', fontSize: '.875rem' }}
                  placeholder="Teléfono (opcional)"
                  value={newPhone} onChange={e => setNewPhone(e.target.value)}
                />
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                  <button className="btn btn-outline" onClick={() => setCreatingNew(false)}>Cancelar</button>
                  <button className="btn btn-primary" onClick={handleNewConversation}>Crear</button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="chat-layout">
          {/* Left panel: list */}
          <div className="conversations-panel">
            <div className="conversations-panel-header">
              <h3>Chats ({convs.length})</h3>
            </div>
            <div className="conversations-list">
              {convs.length === 0 && (
                <div className="empty-state">
                  <div className="empty-state-icon">💬</div>
                  <p>Sin conversaciones</p>
                </div>
              )}
              {conversationList.map(c => {
                const elapsedMinutes = minutesSince(c.updated_at);
                const isDue = c.state !== 'completed' && elapsedMinutes !== null && elapsedMinutes >= 5;
                return (
                <div
                  key={c.id}
                  className={`conv-item${active?.id === c.id ? ' active' : ''}`}
                  onClick={() => handleSelectConv(c)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="avatar">#{c.id}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="conv-item-id">{c.prospect?.name || `Conversación #${c.id}`}</div>
                      <div className="conv-item-addr">{c.prospect?.address || c.prospect?.phone || 'Sin datos aún'}</div>
                    </div>
                  </div>
                  <div className="conv-item-footer" style={{ marginTop: 6 }}>
                    <StateBadge state={c.state} />
                    <span style={{ fontSize: '.7rem', color: isDue ? 'var(--warning)' : 'var(--gray-400)', fontWeight: isDue ? 700 : 500 }}>
                      {formatTime(c.updated_at)} · {elapsedLabel(c.updated_at)}
                    </span>
                  </div>
                  {isDue && (
                    <div style={{ marginTop: 6, fontSize: '.7rem', color: 'var(--warning)', fontWeight: 700 }}>
                      Recordatorio pendiente
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>

          {/* Center: chat */}
          <div className="chat-panel">
            {!active && !loadingConv && (
              <div className="empty-state" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div className="empty-state-icon">🚗</div>
                <p>Selecciona una conversación o crea una nueva</p>
              </div>
            )}
            {loadingConv && (
              <div className="loading-center"><div className="spinner" /></div>
            )}
            {active && !loadingConv && (
              <>
                <div className="chat-header">
                  <div className="chat-header-info">
                    <h4>{active.prospect?.name || `Conversación #${active.id}`}</h4>
                    <p>{active.prospect?.phone || ''} {active.prospect?.address ? `· ${active.prospect.address}` : ''}</p>
                    <p>
                      Última actividad: {formatDateTime(active.updated_at)} · {elapsedLabel(active.updated_at)}
                      {reminderDue ? ' · recordatorio pendiente' : ''}
                    </p>
                  </div>
                  <div className="chat-header-meta">
                    <StateBadge state={active.state} />
                    <span className={`badge ${active.interest_level === 'high' ? 'badge-green' : active.interest_level === 'medium' ? 'badge-yellow' : 'badge-gray'}`}>
                      {active.interest_level}
                    </span>
                  </div>
                </div>

                <div className="messages-area">
                  {messageList.length === 0 && (
                    <div className="empty-state" style={{ padding: 24 }}>
                      <p>Escribe el primer mensaje para iniciar</p>
                    </div>
                  )}
                  {messageList.map(msg => (
                    <div key={msg.id} className={`msg-bubble ${msg.role}`}>
                      <div className="bubble-content" style={{ whiteSpace: 'pre-wrap' }}>{renderMessage(msg.content)}</div>
                      <div className="bubble-time">{formatTime(msg.created_at)}</div>
                    </div>
                  ))}
                  {sending && (
                    <div className="msg-bubble assistant">
                      <div className="bubble-content" style={{ color: 'var(--gray-400)' }}>
                        <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                        {' '}Escribiendo…
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Voucher upload strip */}
                {needsVoucher && (
                  <div className="voucher-section">
                    <p>💳 Pago pendiente — sube el comprobante de transferencia</p>
                    <input
                      type="file" accept="image/*"
                      style={{ fontSize: '.8rem' }}
                      onChange={e => setVoucherFile(e.target.files[0])}
                    />
                    {voucherFile && (
                      <button
                        className="btn btn-success btn-sm"
                        disabled={voucherSending}
                        onClick={handleVoucherUpload}
                      >
                        {voucherSending ? 'Enviando…' : 'Enviar comprobante'}
                      </button>
                    )}
                  </div>
                )}

                {isCompleted && (
                  <div style={{ padding: '10px 16px', background: 'var(--success-light)', borderTop: '1px solid #bbf7d0' }}>
                    <span style={{ fontSize: '.85rem', color: '#057a55', fontWeight: 500 }}>
                      ✅ Conversación completada
                    </span>
                  </div>
                )}

                <div className="chat-input-area">
                  <textarea
                    rows={1}
                    placeholder={isCompleted ? 'Conversación finalizada' : 'Escribe un mensaje…'}
                    disabled={isCompleted || sending}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend('agent'); } }}
                  />
                  <button className="btn btn-outline" disabled={!input.trim() || sending || isCompleted} onClick={() => handleSend('human')}>
                    Humano
                  </button>
                  <button className="btn btn-primary" disabled={!input.trim() || sending || isCompleted} onClick={() => handleSend('agent')}>
                    {sending ? '…' : 'Agente'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right: detail panel */}
          {active && !loadingConv && (
            <div className="detail-panel">
              <div className="detail-section">
                <h5>Cliente</h5>
                <div className="detail-row"><span className="detail-key">Nombre</span><span className="detail-val">{active.prospect?.name || '—'}</span></div>
                <div className="detail-row"><span className="detail-key">Teléfono</span><span className="detail-val">{active.prospect?.phone || '—'}</span></div>
                <div className="detail-row"><span className="detail-key">Email</span><span className="detail-val">{active.prospect?.email || '—'}</span></div>
                <div className="detail-row"><span className="detail-key">Dirección</span><span className="detail-val" style={{ textAlign: 'right', maxWidth: 160 }}>{active.prospect?.address || '—'}</span></div>
              </div>

              <hr className="divider" />

              <div className="detail-section">
                <h5>Conversación</h5>
                <div className="detail-row"><span className="detail-key">ID</span><span className="detail-val">#{active.id}</span></div>
                <div className="detail-row"><span className="detail-key">Estado</span><span className="detail-val"><StateBadge state={active.state} /></span></div>
                <div className="detail-row"><span className="detail-key">Interés</span><span className="detail-val">{active.interest_level}</span></div>
                <div className="detail-row"><span className="detail-key">Cobertura</span><span className="detail-val">{active.coverage_available === null ? '—' : active.coverage_available ? '✅ Sí' : '❌ No'}</span></div>
                <div className="detail-row"><span className="detail-key">Creada</span><span className="detail-val">{formatDateTime(active.created_at)}</span></div>
                <div className="detail-row"><span className="detail-key">Última actividad</span><span className="detail-val">{formatDateTime(active.updated_at)}</span></div>
                <div className="detail-row"><span className="detail-key">Tiempo sin avance</span><span className="detail-val">{elapsedLabel(active.updated_at)}</span></div>
                <div className="detail-row"><span className="detail-key">Último recordatorio</span><span className="detail-val">{active.last_reminder_at ? `${formatDateTime(active.last_reminder_at)} · ${elapsedLabel(active.last_reminder_at)}` : '—'}</span></div>
                <div className="detail-row"><span className="detail-key">Recordatorios</span><span className="detail-val">{active.reminder_count || 0}</span></div>
              </div>

              <hr className="divider" />

              <div className="detail-section">
                <h5>Mensajes</h5>
                <div className="detail-row">
                  <span className="detail-key">Total</span>
                  <span className="detail-val">{messageList.length}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Usuario</span>
                  <span className="detail-val">{messageList.filter(m => m.role === 'user').length}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-key">Agente</span>
                  <span className="detail-val">{messageList.filter(m => m.role === 'assistant').length}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
