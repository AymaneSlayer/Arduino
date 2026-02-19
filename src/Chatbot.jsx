import React, { useState, useEffect, useRef } from 'react';

// ⚠️ Remplacez cette URL par votre vrai webhook n8n
const N8N_WEBHOOK_URL = 'https://votre-instance-n8n.com/webhook/VOTRE-ID-ICI';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'bot',
      text: 'Bonjour ! Je suis l\'assistant SmartIrrigué 🌿\nComment puis-je vous aider avec votre système d\'irrigation ?',
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll vers le bas à chaque nouveau message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Focus sur l'input quand on ouvre
  useEffect(() => {
    if (isOpen) {
      setUnread(0);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = {
      id: Date.now(),
      role: 'user',
      text,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          sessionId: 'irrigation-dashboard',
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) throw new Error('Erreur réseau');

      const data = await response.json();

      // Adaptez selon la structure de réponse de votre workflow n8n
      const botText =
        data.output ||
        data.text ||
        data.message ||
        data.response ||
        'Réponse reçue.';

      const botMsg = {
        id: Date.now() + 1,
        role: 'bot',
        text: botText,
        time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages(prev => [...prev, botMsg]);
      if (!isOpen) setUnread(u => u + 1);

    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          text: '⚠️ Impossible de joindre le serveur n8n. Vérifiez votre webhook.',
          time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      id: Date.now(),
      role: 'bot',
      text: 'Conversation réinitialisée. Comment puis-je vous aider ?',
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    }]);
  };

  return (
    <>
      {/* Fenêtre du chat */}
      <div className={`chat-window ${isOpen ? 'chat-open' : ''}`}>

        {/* Header */}
        <div className="chat-header">
          <div className="chat-header-left">
            <div className="chat-avatar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="var(--teal)" opacity="0.2"/>
                <path d="M8 14s1.5 2 4 2 4-2 4-2" strokeLinecap="round"/>
                <line x1="9" y1="9" x2="9.01" y2="9" strokeWidth="3" strokeLinecap="round"/>
                <line x1="15" y1="9" x2="15.01" y2="9" strokeWidth="3" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <p className="chat-title">Assistant Irrigation</p>
              <p className="chat-subtitle">
                <span className="chat-online-dot" /> Connecté via n8n
              </p>
            </div>
          </div>
          <div className="chat-header-actions">
            <button className="chat-icon-btn" onClick={clearChat} title="Réinitialiser">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                <polyline points="1 4 1 10 7 10"/>
                <path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
              </svg>
            </button>
            <button className="chat-icon-btn" onClick={() => setIsOpen(false)} title="Fermer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="chat-messages">
          {messages.map(msg => (
            <div key={msg.id} className={`chat-msg ${msg.role === 'user' ? 'msg-user' : 'msg-bot'}`}>
              {msg.role === 'bot' && (
                <div className="msg-bot-avatar">AI</div>
              )}
              <div className={`msg-bubble ${msg.isError ? 'msg-error' : ''}`}>
                {msg.text.split('\n').map((line, i) => (
                  <span key={i}>{line}{i < msg.text.split('\n').length - 1 && <br />}</span>
                ))}
                <span className="msg-time">{msg.time}</span>
              </div>
            </div>
          ))}

          {/* Indicateur de chargement */}
          {loading && (
            <div className="chat-msg msg-bot">
              <div className="msg-bot-avatar">AI</div>
              <div className="msg-bubble typing-bubble">
                <span className="dot" /><span className="dot" /><span className="dot" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Suggestions rapides */}
        <div className="chat-suggestions">
          {['État des capteurs', 'Démarrer arrosage', 'Niveau réservoir'].map(s => (
            <button key={s} className="suggestion-chip" onClick={() => {
              setInput(s);
              setTimeout(() => sendMessage(), 50);
            }}>{s}</button>
          ))}
        </div>

        {/* Input */}
        <div className="chat-input-area">
          <textarea
            ref={inputRef}
            className="chat-input"
            placeholder="Posez votre question..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            disabled={loading}
          />
          <button
            className={`chat-send-btn ${input.trim() && !loading ? 'send-active' : ''}`}
            onClick={sendMessage}
            disabled={!input.trim() || loading}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>

        <p className="chat-footer-note">Propulsé par n8n · SmartIrrigué</p>
      </div>

      {/* Bouton flottant */}
      <button
        className={`chat-fab ${isOpen ? 'fab-open' : ''}`}
        onClick={() => setIsOpen(v => !v)}
        aria-label="Ouvrir le chatbot"
      >
        {isOpen ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="22" height="22">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
          </svg>
        )}
        {unread > 0 && !isOpen && (
          <span className="fab-badge">{unread}</span>
        )}
      </button>
    </>
  );
};

export default Chatbot;