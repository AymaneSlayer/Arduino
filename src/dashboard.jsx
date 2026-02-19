import React, { useState, useEffect, useRef, memo } from 'react';

// ══════════════════════════════════════════
// HORLOGE ISOLÉE — ne provoque AUCUN re-render dans Dashboard
// ══════════════════════════════════════════
const LiveClock = memo(() => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="clock-block">
      <span className="clock-time">
        {time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
      <span className="clock-date">
        {time.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
      </span>
    </div>
  );
});

// --- Sparkline ---
const Sparkline = memo(({ data, color }) => {
  const w = 120, h = 40;
  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 6) - 3;
    return `${x},${y}`;
  }).join(' ');
  const id = `sg${color.replace('#', '')}`;
  return (
    <svg width={w} height={h} className="sparkline">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${pts} ${w},${h}`} fill={`url(#${id})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
});

// --- Gauge circulaire ---
const CircularGauge = memo(({ value, max = 100, color, size = 100 }) => {
  const r = 40, cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(value / max, 1));
  return (
    <svg width={size} height={size} className="gauge-svg">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1)' }} />
      <text x={cx} y={cy + 6} textAnchor="middle" fill="white" fontSize="16" fontWeight="700" fontFamily="inherit">
        {Math.round(value)}%
      </text>
    </svg>
  );
});

// --- Bar Chart ---
const BarChart = memo(({ data }) => {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="bar-chart">
      {data.map((d, i) => (
        <div key={i} className="bar-col">
          <div className="bar-track">
            <div className="bar-fill" style={{ height: `${(d.value / max) * 100}%`, backgroundColor: d.color || '#00d4aa', animationDelay: `${i * 0.08}s` }} />
          </div>
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
});

// --- Badge Bluetooth ---
const BluetoothBadge = memo(({ connected, status }) => (
  <div className={`bt-status-badge ${connected ? 'bt-connected' : 'bt-disconnected'}`} title={status}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
      <path d="M6.5 6.5l11 11L12 23V1l5.5 5.5-11 11" />
    </svg>
    <span>{connected ? 'Bluetooth OK' : 'Bluetooth hors ligne'}</span>
    <span className={`bt-dot ${connected ? 'bt-dot-on' : 'bt-dot-off'}`} />
  </div>
));

// ══════════════════════════════════════════
// DASHBOARD PRINCIPAL
// ══════════════════════════════════════════
const Dashboard = memo(({ btConnected, btStatus, sensorData, sendCommand, toggleIrrigation }) => {
  const [irrigating, setIrrigating] = useState(false);
  const [autoMode, setAutoMode] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  const [sensors, setSensors] = useState({
    hum: 0, temp: 0, water: 0, flow: 0, pressure: 0, ph: 0,
  });

  const [history, setHistory] = useState({
    hum: Array(20).fill(0),
    temp: Array(20).fill(0),
    flow: Array(20).fill(0),
  });

  const [weeklyData] = useState([
    { label: 'Lun', value: 45, color: '#00d4aa' },
    { label: 'Mar', value: 68, color: '#00d4aa' },
    { label: 'Mer', value: 32, color: '#00d4aa' },
    { label: 'Jeu', value: 81, color: '#38bdf8' },
    { label: 'Ven', value: 55, color: '#00d4aa' },
    { label: 'Sam', value: 20, color: '#00d4aa' },
    { label: 'Dim', value: 40, color: '#00d4aa' },
  ]);

  const [alerts, setAlerts] = useState([
    { id: 1, type: 'info', msg: 'En attente de données Bluetooth...', time: '--:--' },
  ]);

  // Mise à jour capteurs seulement si les données changent vraiment
  const prevSensorRef = useRef('');
  useEffect(() => {
    if (!sensorData || !sensorData.connected) return;
    const key = `${sensorData.temp}-${sensorData.hum}-${sensorData.water}-${sensorData.flow}`;
    if (prevSensorRef.current === key) return;
    prevSensorRef.current = key;

    setLastUpdate(new Date());

    setSensors(prev => {
      const next = { ...prev };
      ['hum', 'temp', 'water', 'flow', 'pressure', 'ph'].forEach(k => {
        if (typeof sensorData[k] === 'number' && !isNaN(sensorData[k])) next[k] = sensorData[k];
      });
      return next;
    });

    setHistory(h => ({
      hum: [...h.hum.slice(-19), sensorData.hum ?? h.hum[h.hum.length - 1]],
      temp: [...h.temp.slice(-19), sensorData.temp ?? h.temp[h.temp.length - 1]],
      flow: [...h.flow.slice(-19), sensorData.flow ?? h.flow[h.flow.length - 1]],
    }));

    setAlerts(prev => prev.filter(a => a.id !== 1));

    if (sensorData.hum !== undefined && sensorData.hum < 20) {
      const t = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      setAlerts(prev => prev.find(a => a.id === 999) ? prev : [
        { id: 999, type: 'warning', msg: `Humidité critique : ${sensorData.hum}%`, time: t },
        ...prev.slice(0, 2)
      ]);
    }
  }, [sensorData]);

  const handleIrrigation = () => {
    const next = !irrigating;
    setIrrigating(next);
    toggleIrrigation(next);
  };

  const humColor = sensors.hum < 20 ? '#ef4444' : sensors.hum < 40 ? '#f59e0b' : '#00d4aa';
  const humLabel = sensors.hum < 20 ? 'Critique' : sensors.hum < 40 ? 'Faible' : 'Optimal';
  const waterColor = sensors.water < 20 ? '#ef4444' : sensors.water < 50 ? '#f59e0b' : '#00d4aa';
  const waterLabel = sensors.water < 20 ? 'Bas' : sensors.water < 50 ? 'Moyen' : 'Bon';
  const fmt = v => btConnected ? v : '—';

  return (
    <div className="dashboard">

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-left">
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">
            Surveillance en temps réel — Smart Irrigué
            {lastUpdate && btConnected && (
              <span style={{ marginLeft: 10, color: '#00d4aa', fontSize: '0.75rem' }}>
                ↻ {lastUpdate.toLocaleTimeString('fr-FR')}
              </span>
            )}
          </p>
        </div>
        <div className="dash-header-right">
          <div className="live-badge">
            <span className={`pulse-dot ${btConnected ? '' : 'pulse-dot-off'}`} />
            {btConnected ? 'En direct' : 'Hors ligne'}
          </div>

          {/* ← Horloge dans son propre composant isolé */}
          <LiveClock />

          <BluetoothBadge connected={btConnected} status={btStatus} />
          <button className={`irrig-btn ${irrigating ? 'irrig-active' : ''}`} onClick={handleIrrigation}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z" />
            </svg>
            {irrigating ? "Arrêter l'arrosage" : 'Arrosage Manuel'}
          </button>
        </div>
      </header>

      {/* Bannière Bluetooth hors ligne */}
      {!btConnected && (
        <div className="alert-banner alert-banner-info">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <path d="M6.5 6.5l11 11L12 23V1l5.5 5.5-11 11" />
          </svg>
          {btStatus} — Lancez le serveur : <code>node server.js</code>
        </div>
      )}

      {/* Bannière humidité critique */}
      {btConnected && sensors.hum < 20 && sensors.hum > 0 && (
        <div className="alert-banner">
          Alerte : Humidité critique ({sensors.hum}%) — Arrosage recommandé
        </div>
      )}

      {/* KPI Grid */}
      <div className="kpi-grid">

        {/* Humidité */}
        <div className={`kpi-card ${btConnected && sensors.hum < 20 && sensors.hum > 0 ? 'kpi-critical' : ''}`}>
          <div className="kpi-top">
            <div className="kpi-info">
              <span className="kpi-label">💧 Humidité du Sol</span>
              <span className="kpi-value">{fmt(sensors.hum)}<span className="kpi-unit">%</span></span>
              <span className="kpi-badge" style={{ color: btConnected ? humColor : '#64748b' }}>
                ● {btConnected ? humLabel : 'N/A'}
              </span>
            </div>
            <CircularGauge value={btConnected ? sensors.hum : 0} color={btConnected ? humColor : '#334155'} />
          </div>
          <Sparkline data={history.hum} color={btConnected ? humColor : '#334155'} />
          <div className="progress-bar-wrap">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${btConnected ? sensors.hum : 0}%`, background: humColor }} />
            </div>
          </div>
        </div>

        {/* Température */}
        <div className="kpi-card">
          <div className="kpi-top">
            <div className="kpi-info">
              <span className="kpi-label">🌡 Température</span>
              <span className="kpi-value">{fmt(sensors.temp)}<span className="kpi-unit">°C</span></span>
              <span className="kpi-badge" style={{ color: '#f59e0b' }}>
                ● {btConnected ? 'Capteur actif' : 'En attente'}
              </span>
            </div>
            <div className="thermo-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" width="48" height="48">
                <path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z" />
              </svg>
            </div>
          </div>
          <Sparkline data={history.temp} color="#f59e0b" />
          <div className="kpi-meta"><span>Min 18°C</span><span>Max 34°C</span></div>
        </div>

        {/* Réservoir */}
        <div className="kpi-card">
          <div className="kpi-top">
            <div className="kpi-info">
              <span className="kpi-label">🫙 Niveau Réservoir</span>
              <span className="kpi-value">
                {btConnected && sensors.water > 0 ? Math.round(sensors.water * 12) : '—'}
                <span className="kpi-unit">L</span>
              </span>
              <span className="kpi-badge" style={{ color: btConnected && sensors.water > 0 ? waterColor : '#64748b' }}>
                ● {btConnected && sensors.water > 0 ? waterLabel : 'En attente'}
              </span>
            </div>
            <div className="tank-viz">
              <div className="tank-fill" style={{ height: `${btConnected ? sensors.water : 0}%`, backgroundColor: waterColor }} />
              <div className="tank-pct">{btConnected && sensors.water > 0 ? `${Math.round(sensors.water)}%` : '—'}</div>
            </div>
          </div>
          <div className="kpi-meta"><span>Capacité 1200 L</span><span>Réservoir A</span></div>
        </div>

        {/* Débit */}
        <div className="kpi-card">
          <div className="kpi-top">
            <div className="kpi-info">
              <span className="kpi-label">🌊 Débit d'eau</span>
              <span className="kpi-value">
                {btConnected && sensors.flow > 0 ? sensors.flow : '—'}
                <span className="kpi-unit">L/s</span>
              </span>
              <span className="kpi-badge" style={{ color: irrigating && btConnected ? '#00d4aa' : '#64748b' }}>
                {irrigating && btConnected ? '● Actif' : '● Inactif'}
              </span>
            </div>
            <div className={`flow-anim ${irrigating ? 'flowing' : ''}`}>
              <svg viewBox="0 0 48 48" fill="none" stroke={irrigating && btConnected ? '#00d4aa' : '#334155'} strokeWidth="2" width="48" height="48">
                <path d="M6 24C6 24 18 10 24 10C30 10 42 24 42 24C42 24 30 38 24 38C18 38 6 24 6 24Z" />
                <circle cx="24" cy="24" r="6" fill={irrigating && btConnected ? '#00d4aa33' : 'none'} />
              </svg>
            </div>
          </div>
          <Sparkline data={history.flow} color="#38bdf8" />
          <div className="kpi-meta">
            <span>Pression {btConnected && sensors.pressure > 0 ? `${sensors.pressure} bar` : '—'}</span>
            <span>pH {btConnected && sensors.ph > 0 ? sensors.ph : '—'}</span>
          </div>
        </div>

      </div>

      {/* Ligne 2 */}
      <div className="dash-row-2">

        <div className="panel chart-panel">
          <div className="panel-header">
            <h3>Consommation hebdomadaire</h3>
            <span className="panel-tag">Litres / jour</span>
          </div>
          <BarChart data={weeklyData} />
        </div>

        <div className="panel zones-panel">
          <div className="panel-header">
            <h3>Zones d'irrigation</h3>
            <div className="auto-toggle">
              <span>Auto</span>
              <button className={`toggle-btn ${autoMode ? 'toggle-on' : ''}`} onClick={() => setAutoMode(v => !v)}>
                <span className="toggle-thumb" />
              </button>
            </div>
          </div>
          <div className="zones-list">
            {[
              { name: 'Zone A — Verger', hum: 72, active: true },
              { name: 'Zone B — Légumes', hum: 18, active: false },
              { name: 'Zone C — Gazons', hum: 54, active: true },
              { name: 'Zone D — Serre', hum: 88, active: true },
            ].map((z, i) => (
              <div key={i} className="zone-row">
                <div className="zone-dot" style={{ background: z.hum < 25 ? '#ef4444' : z.active ? '#00d4aa' : '#334155' }} />
                <span className="zone-name">{z.name}</span>
                <div className="zone-bar-wrap">
                  <div className="zone-bar-fill" style={{ width: `${z.hum}%`, background: z.hum < 25 ? '#ef4444' : '#00d4aa' }} />
                </div>
                <span className="zone-pct">{z.hum}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel alerts-panel">
          <div className="panel-header">
            <h3>Alertes récentes</h3>
            <span className="alert-count">{alerts.length}</span>
          </div>
          <ul className="alerts-list">
            {alerts.map(a => (
              <li key={a.id} className={`alert-item alert-${a.type}`}>
                <div className="alert-icon">
                  {a.type === 'warning' && '⚠'}
                  {a.type === 'info' && 'ℹ'}
                  {a.type === 'success' && '✓'}
                </div>
                <div className="alert-body"><p>{a.msg}</p><span>{a.time}</span></div>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </div>
  );
});

export default Dashboard;