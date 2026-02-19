import React, { useState, useEffect } from 'react';

// ─── Icônes SVG ───────────────────────────────────────────────
const icons = {
  humidity: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z" />
    </svg>
  ),
  temp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z" />
    </svg>
  ),
  ph: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12h4M12 8v8" />
    </svg>
  ),
  rain: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 17.58A5 5 0 0018 8h-1.26A8 8 0 104 15.25M8 19v2M8 13v2M16 19v2M16 13v2M12 21v2M12 15v2" />
    </svg>
  ),
  sun: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  ),
  flow: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  ),
  pressure: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2a10 10 0 100 20A10 10 0 0012 2z" />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
  tank: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18" />
    </svg>
  ),
  leak: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
};

// ─── Configuration initiale des capteurs ──────────────────────
const initialSensors = [
  // Sol
  { id: 1, name: 'Humidité Sol', category: 'Sol', unit: '%', icon: 'humidity', value: 62, min: 0, max: 100, seuil: 30, color: '#00d4aa', pin: 'A0' },
  { id: 2, name: 'Température Sol', category: 'Sol', unit: '°C', icon: 'temp', value: 21, min: 0, max: 60, seuil: 35, color: '#f59e0b', pin: 'A1' },
  { id: 3, name: 'pH Sol', category: 'Sol', unit: 'pH', icon: 'ph', value: 7.1, min: 0, max: 14, seuil: 8.5, color: '#a78bfa', pin: 'A2' },
  // Environnement
  { id: 4, name: 'Température Air', category: 'Environnement', unit: '°C', icon: 'temp', value: 24, min: -10, max: 60, seuil: 38, color: '#f59e0b', pin: 'D2' },
  { id: 5, name: 'Humidité Air', category: 'Environnement', unit: '%', icon: 'humidity', value: 55, min: 0, max: 100, seuil: 20, color: '#38bdf8', pin: 'D3' },
  { id: 6, name: 'Pluviomètre', category: 'Environnement', unit: 'mm', icon: 'rain', value: 0, min: 0, max: 50, seuil: 5, color: '#60a5fa', pin: 'D4' },
  { id: 7, name: 'Luminosité', category: 'Environnement', unit: 'lux', icon: 'sun', value: 820, min: 0, max: 1200, seuil: 900, color: '#fbbf24', pin: 'A3' },
  // Système
  { id: 8, name: 'Débit Eau', category: 'Système', unit: 'L/s', icon: 'flow', value: 3.2, min: 0, max: 10, seuil: 8, color: '#00d4aa', pin: 'D5' },
  { id: 9, name: 'Pression', category: 'Système', unit: 'bar', icon: 'pressure', value: 1.8, min: 0, max: 5, seuil: 4, color: '#f43f5e', pin: 'D6' },
  { id: 10, name: 'Niveau Réservoir', category: 'Système', unit: '%', icon: 'tank', value: 78, min: 0, max: 100, seuil: 20, color: '#38bdf8', pin: 'A4' },

];

// ─── Composant carte capteur ───────────────────────────────────
const SensorCard = ({ sensor, onSeuilChange }) => {
  const [editSeuil, setEditSeuil] = useState(false);
  const [seuilInput, setSeuilInput] = useState(sensor.seuil);

  const percent = ((sensor.value - sensor.min) / (sensor.max - sensor.min)) * 100;
  const isAlert = sensor.id === 11
    ? sensor.value === 1
    : sensor.value >= sensor.seuil;
  const isCritical = sensor.id === 1 && sensor.value < 30;

  const statusColor = isCritical || isAlert ? '#ef4444' : sensor.color;
  const statusLabel = sensor.id === 11
    ? (sensor.value === 1 ? 'FUITE DÉTECTÉE !' : 'Aucune fuite')
    : isCritical ? 'Critique'
      : isAlert ? 'Seuil atteint'
        : 'Normal';

  return (
    <div className={`sensor-card-full ${isAlert || isCritical ? 'sensor-alert' : ''}`}
      style={{ '--accent': statusColor }}>

      {/* Indicateur alerte */}
      {(isAlert || isCritical) && (
        <div className="sensor-alert-badge">⚠ Alerte</div>
      )}

      {/* Header */}
      <div className="scf-header">
        <div className="scf-icon" style={{ color: statusColor, background: statusColor + '22' }}>
          {icons[sensor.icon]}
        </div>
        <div className="scf-meta">
          <span className="scf-name">{sensor.name}</span>
          <span className="scf-category">{sensor.category} · Pin {sensor.pin}</span>
        </div>
        <div className="scf-status-dot" style={{ background: statusColor }} />
      </div>

      {/* Valeur */}
      <div className="scf-value-row">
        <span className="scf-value" style={{ color: statusColor }}>
          {sensor.id === 11 ? (sensor.value === 1 ? 'OUI' : 'NON') : sensor.value}
        </span>
        <span className="scf-unit">{sensor.unit}</span>
      </div>

      {/* Barre de progression */}
      {sensor.id !== 11 && (
        <div className="scf-bar-track">
          <div className="scf-bar-fill"
            style={{ width: `${Math.min(percent, 100)}%`, background: statusColor }} />
          {/* Seuil marker */}
          <div className="scf-seuil-marker"
            style={{ left: `${((sensor.seuil - sensor.min) / (sensor.max - sensor.min)) * 100}%` }} />
        </div>
      )}

      {/* Status */}
      <div className="scf-footer">
        <span className="scf-status-label" style={{ color: statusColor }}>
          ● {statusLabel}
        </span>

        {/* Seuil configurable */}
        {sensor.id !== 11 && (
          <div className="scf-seuil">
            {editSeuil ? (
              <div className="seuil-edit">
                <input
                  type="number"
                  value={seuilInput}
                  onChange={e => setSeuilInput(e.target.value)}
                  className="seuil-input"
                />
                <button className="seuil-save" onClick={() => {
                  onSeuilChange(sensor.id, Number(seuilInput));
                  setEditSeuil(false);
                }}>✓</button>
              </div>
            ) : (
              <button className="seuil-btn" onClick={() => setEditSeuil(true)}>
                Seuil: {sensor.seuil}{sensor.unit}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Page principale Capteurs ──────────────────────────────────
const Capteurs = () => {
  const [sensors, setSensors] = useState(initialSensors);
  const [arduinoConnected, setArduinoConnected] = useState(true);
  const [lastSync, setLastSync] = useState(new Date());
  const [filter, setFilter] = useState('Tous');
  const [arduinoIP, setArduinoIP] = useState('192.168.1.100');
  const [editIP, setEditIP] = useState(false);

  const categories = ['Tous', 'Sol', 'Environnement', 'Système'];

  // Simulation données ESP8266 (remplacez par fetch réel)
  useEffect(() => {
    const interval = setInterval(() => {
      // À remplacer par :
      // fetch(`http://${arduinoIP}/api/sensors`)
      //   .then(r => r.json())
      //   .then(data => setSensors(...))

      setSensors(prev => prev.map(s => {
        if (s.id === 11) return s; // fuite = pas de simulation
        const delta = (Math.random() - 0.5) * (s.max - s.min) * 0.03;
        const newVal = +(Math.min(s.max, Math.max(s.min, s.value + delta))).toFixed(1);
        return { ...s, value: newVal };
      }));
      setLastSync(new Date());
    }, 3000);

    return () => clearInterval(interval);
  }, [arduinoIP]);

  const handleSeuilChange = (id, newSeuil) => {
    setSensors(prev => prev.map(s => s.id === id ? { ...s, seuil: newSeuil } : s));
  };

  const filtered = filter === 'Tous' ? sensors : sensors.filter(s => s.category === filter);
  const alertCount = sensors.filter(s => s.id === 11 ? s.value === 1 : s.value >= s.seuil).length;

  return (
    <div className="dashboard">

      {/* Header */}
      <header className="dash-header">
        <div>
          <h1 className="page-title">Gestion des Capteurs</h1>
          <p className="page-subtitle">{sensors.length} capteurs connectés à l'ESP8266</p>
        </div>
        <div className="dash-header-right">
          {alertCount > 0 && (
            <div className="live-badge" style={{ background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.3)', color: '#ef4444' }}>
              ⚠ {alertCount} alerte{alertCount > 1 ? 's' : ''}
            </div>
          )}
          <div className="live-badge">
            <span className="pulse-dot" style={{ background: arduinoConnected ? 'var(--teal)' : '#ef4444' }} />
            ESP8266 {arduinoConnected ? 'Connecté' : 'Déconnecté'}
          </div>
        </div>
      </header>

      {/* Bloc statut ESP8266 */}
      <div className="arduino-status-bar">
        <div className="arduino-info">
          <div className="arduino-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2" width="20" height="20">
              <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
              <line x1="12" y1="12" x2="12" y2="16" /><line x1="10" y1="14" x2="14" y2="14" />
            </svg>
          </div>
          <div>
            <p className="arduino-title">ESP8266 NodeMCU</p>
            <p className="arduino-sub">
              Dernière synchro : {lastSync.toLocaleTimeString('fr-FR')} · {sensors.length} capteurs actifs
            </p>
          </div>
        </div>

        {/* IP configurable */}
        <div className="arduino-ip">
          <span className="arduino-ip-label">IP :</span>
          {editIP ? (
            <div style={{ display: 'flex', gap: 6 }}>
              <input className="seuil-input" value={arduinoIP}
                onChange={e => setArduinoIP(e.target.value)} style={{ width: 140 }} />
              <button className="seuil-save" onClick={() => setEditIP(false)}>✓</button>
            </div>
          ) : (
            <button className="seuil-btn" onClick={() => setEditIP(true)}>
              http://{arduinoIP}/api
            </button>
          )}
        </div>

        <button className="irrig-btn" style={{ padding: '8px 14px', fontSize: '0.8rem' }}
          onClick={() => setArduinoConnected(v => !v)}>
          {arduinoConnected ? 'Simuler déconnexion' : 'Reconnecter'}
        </button>
      </div>

      {/* Filtres par catégorie */}
      <div className="capteurs-filters">
        {categories.map(cat => (
          <button
            key={cat}
            className={`filter-btn ${filter === cat ? 'filter-active' : ''}`}
            onClick={() => setFilter(cat)}
          >
            {cat}
            <span className="filter-count">
              {cat === 'Tous' ? sensors.length : sensors.filter(s => s.category === cat).length}
            </span>
          </button>
        ))}
      </div>

      {/* Grille capteurs */}
      <div className="sensors-grid">
        {filtered.map(sensor => (
          <SensorCard
            key={sensor.id}
            sensor={sensor}
            onSeuilChange={handleSeuilChange}
          />
        ))}
      </div>

      {/* Note intégration ESP8266 */}
      <div className="arduino-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2" width="16" height="16">
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <p>
          Pour connecter votre ESP8266 : remplacez la simulation dans <code>Capteurs.jsx</code> par{' '}
          <code>fetch(`http://$&#123;arduinoIP&#125;/api/sensors`)</code> dans le <code>useEffect</code>.
          Votre ESP8266 doit exposer un endpoint JSON avec les valeurs des capteurs.
        </p>
      </div>

    </div>
  );
};

export default Capteurs;