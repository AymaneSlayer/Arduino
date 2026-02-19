import React, { useState, useEffect } from 'react';

// ─── Génération de données historiques simulées ───
const generateHistoricalData = (days = 30) => {
  const data = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    data.push({
      date: date.toISOString().split('T')[0],
      dateLabel: date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      humidity: Math.floor(40 + Math.random() * 40),
      temperature: Math.floor(18 + Math.random() * 15),
      waterLevel: Math.floor(60 + Math.random() * 35),
      rainfall: Math.random() > 0.7 ? Math.floor(Math.random() * 25) : 0,
      irrigationTime: Math.floor(20 + Math.random() * 40),
      waterUsed: Math.floor(150 + Math.random() * 200),
    });
  }
  
  return data;
};

// ─── Graphique ligne simple ───
const LineChart = ({ data, dataKey, color, label, unit }) => {
  if (!data || data.length === 0) return null;
  
  const max = Math.max(...data.map(d => d[dataKey]), 1);
  const min = Math.min(...data.map(d => d[dataKey]));
  const range = max - min || 1;
  
  const width = 100;
  const height = 60;
  
  const points = data.slice(-15).map((d, i) => {
    const x = (i / 14) * width;
    const y = height - ((d[dataKey] - min) / range) * (height - 10) - 5;
    return `${x},${y}`;
  }).join(' ');
  
  return (
    <div className="history-chart-container">
      <div className="history-chart-header">
        <span className="history-chart-label">{label}</span>
        <span className="history-chart-value" style={{ color }}>
          {data[data.length - 1][dataKey]} {unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="history-line-chart">
        <defs>
          <linearGradient id={`grad-${dataKey}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon
          points={`0,${height} ${points} ${width},${height}`}
          fill={`url(#grad-${dataKey})`}
        />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="history-chart-footer">
        <span>Min: {min}{unit}</span>
        <span>Max: {max}{unit}</span>
      </div>
    </div>
  );
};

// ─── Composant principal Historique ───
const Historique = () => {
  const [period, setPeriod] = useState('30days');
  const [historicalData, setHistoricalData] = useState([]);
  const [selectedMetric, setSelectedMetric] = useState('all');
  const [exportLoading, setExportLoading] = useState(false);
  
  useEffect(() => {
    const days = period === '7days' ? 7 : period === '30days' ? 30 : 90;
    setHistoricalData(generateHistoricalData(days));
  }, [period]);
  
  const exportToCSV = () => {
    setExportLoading(true);
    
    // Créer le CSV
    const headers = ['Date', 'Humidité (%)', 'Température (°C)', 'Niveau Eau (%)', 'Pluie (mm)', 'Temps Arrosage (min)', 'Eau Utilisée (L)'];
    const rows = historicalData.map(d => [
      d.date,
      d.humidity,
      d.temperature,
      d.waterLevel,
      d.rainfall,
      d.irrigationTime,
      d.waterUsed,
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');
    
    // Télécharger
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `historique-irrigation-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    setTimeout(() => setExportLoading(false), 500);
  };
  
  // Statistiques globales
  const stats = historicalData.length > 0 ? {
    avgHumidity: Math.round(historicalData.reduce((sum, d) => sum + d.humidity, 0) / historicalData.length),
    avgTemp: Math.round(historicalData.reduce((sum, d) => sum + d.temperature, 0) / historicalData.length),
    totalWater: historicalData.reduce((sum, d) => sum + d.waterUsed, 0),
    totalRainfall: historicalData.reduce((sum, d) => sum + d.rainfall, 0),
    totalIrrigationTime: historicalData.reduce((sum, d) => sum + d.irrigationTime, 0),
    daysWithRain: historicalData.filter(d => d.rainfall > 0).length,
  } : {
    avgHumidity: 0,
    avgTemp: 0,
    totalWater: 0,
    totalRainfall: 0,
    totalIrrigationTime: 0,
    daysWithRain: 0,
  };
  
  return (
    <div className="dashboard">
      
      {/* Header */}
      <header className="dash-header">
        <div>
          <h1 className="page-title">Historique</h1>
          <p className="page-subtitle">Données historiques des capteurs et arrosages</p>
        </div>
        <div className="dash-header-right">
          <select 
            className="period-select" 
            value={period} 
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="7days">7 derniers jours</option>
            <option value="30days">30 derniers jours</option>
            <option value="90days">90 derniers jours</option>
          </select>
          
          <button 
            className="irrig-btn"
            onClick={exportToCSV}
            disabled={exportLoading || historicalData.length === 0}
            style={{ gap: 10 }}
          >
            {exportLoading ? (
              <>
                <span className="pdf-spinner" />
                Export...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Exporter CSV
              </>
            )}
          </button>
        </div>
      </header>
      
      {/* Stats globales */}
      <div className="history-stats-grid">
        <div className="history-stat-card">
          <div className="stat-icon" style={{ background: 'rgba(0,212,170,0.15)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2" width="20" height="20">
              <path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"/>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-label">Humidité moyenne</span>
            <span className="stat-value">{stats.avgHumidity}%</span>
          </div>
        </div>
        
        <div className="history-stat-card">
          <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.15)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" width="20" height="20">
              <path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z"/>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-label">Température moyenne</span>
            <span className="stat-value">{stats.avgTemp}°C</span>
          </div>
        </div>
        
        <div className="history-stat-card">
          <div className="stat-icon" style={{ background: 'rgba(56,189,248,0.15)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2" width="20" height="20">
              <path d="M20 17.58A5 5 0 0018 8h-1.26A8 8 0 104 15.25"/>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-label">Précipitations totales</span>
            <span className="stat-value">{stats.totalRainfall} mm</span>
            <span className="stat-sub">{stats.daysWithRain} jours de pluie</span>
          </div>
        </div>
        
        <div className="history-stat-card">
          <div className="stat-icon" style={{ background: 'rgba(0,212,170,0.15)' }}>
            💧
          </div>
          <div className="stat-content">
            <span className="stat-label">Eau consommée</span>
            <span className="stat-value">{stats.totalWater} L</span>
            <span className="stat-sub">{stats.totalIrrigationTime} min d'arrosage</span>
          </div>
        </div>
      </div>
      
      {/* Graphiques */}
      <div className="history-charts-section">
        <div className="panel-header" style={{ marginBottom: 20 }}>
          <h3>Évolution des paramètres</h3>
          <div className="metric-filters">
            {[
              { id: 'all', label: 'Tout' },
              { id: 'environment', label: 'Environnement' },
              { id: 'irrigation', label: 'Irrigation' },
            ].map(m => (
              <button 
                key={m.id}
                className={`metric-filter-btn ${selectedMetric === m.id ? 'active' : ''}`}
                onClick={() => setSelectedMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        
        <div className="history-charts-grid">
          {historicalData.length > 0 && (selectedMetric === 'all' || selectedMetric === 'environment') && (
            <>
              <LineChart 
                data={historicalData} 
                dataKey="humidity" 
                color="#00d4aa" 
                label="Humidité du sol"
                unit="%"
              />
              <LineChart 
                data={historicalData} 
                dataKey="temperature" 
                color="#f59e0b" 
                label="Température"
                unit="°C"
              />
              <LineChart 
                data={historicalData} 
                dataKey="rainfall" 
                color="#38bdf8" 
                label="Précipitations"
                unit=" mm"
              />
            </>
          )}
          
          {historicalData.length > 0 && (selectedMetric === 'all' || selectedMetric === 'irrigation') && (
            <>
              <LineChart 
                data={historicalData} 
                dataKey="waterLevel" 
                color="#38bdf8" 
                label="Niveau réservoir"
                unit="%"
              />
              <LineChart 
                data={historicalData} 
                dataKey="irrigationTime" 
                color="#00d4aa" 
                label="Temps d'arrosage"
                unit=" min"
              />
              <LineChart 
                data={historicalData} 
                dataKey="waterUsed" 
                color="#a78bfa" 
                label="Eau utilisée"
                unit=" L"
              />
            </>
          )}
        </div>
      </div>
      
      {/* Tableau données brutes */}
      {historicalData.length > 0 && (
        <div className="panel" style={{ marginTop: 20 }}>
          <div className="panel-header">
            <h3>Données détaillées</h3>
            <span className="panel-tag">{historicalData.length} entrées</span>
          </div>
          
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Humidité</th>
                  <th>Temp.</th>
                  <th>Niveau eau</th>
                  <th>Pluie</th>
                  <th>Arrosage</th>
                  <th>Eau utilisée</th>
                </tr>
              </thead>
              <tbody>
                {historicalData.slice().reverse().slice(0, 15).map((d, i) => (
                  <tr key={i}>
                    <td className="td-date">{d.dateLabel}</td>
                    <td className="td-mono">
                      <span className={`value-badge ${d.humidity < 30 ? 'badge-warning' : 'badge-ok'}`}>
                        {d.humidity}%
                      </span>
                    </td>
                    <td className="td-mono">{d.temperature}°C</td>
                    <td className="td-mono">{d.waterLevel}%</td>
                    <td className="td-mono">{d.rainfall > 0 ? `${d.rainfall} mm` : '—'}</td>
                    <td className="td-mono">{d.irrigationTime} min</td>
                    <td className="td-mono">{d.waterUsed} L</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <p className="table-note">
            💡 Affichage des 15 entrées les plus récentes. Exportez en CSV pour obtenir l'historique complet.
          </p>
        </div>
      )}
      
    </div>
  );
};

export default Historique;