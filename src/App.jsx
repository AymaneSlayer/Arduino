import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './sidebar';
import Dashboard from './dashboard';
import Capteurs from './Capteurs';
import Reporting from './Reporting';
import Chatbot from './Chatbot';
import './style.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [btConnected, setBtConnected] = useState(false);
  const [btStatus, setBtStatus] = useState('En attente — lancez node server.js');
  const [sensorData, setSensorData] = useState(null);

  const prevDataRef = useRef('');

  const fetchData = useCallback(async () => {
    try {
      // On interroge l'API du serveur Node sur le port 8081 au lieu du fichier statique
      const res = await fetch('http://localhost:8081/api/data');
      const data = await res.json();
      const key = `${data.temp}-${data.hum}-${data.water}-${data.flow}-${data.connected}`;
      if (prevDataRef.current === key) return;
      prevDataRef.current = key;
      setBtConnected(data.connected === true);
      setBtStatus(data.connected ? 'Bluetooth HC-05 connecté' : 'En attente Bluetooth...');
      setSensorData(data);
    } catch {
      if (prevDataRef.current !== 'err') {
        prevDataRef.current = 'err';
        setBtConnected(false);
        setBtStatus('Lancez node server.js pour démarrer');
      }
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const toggleIrrigation = useCallback((active) => {
    console.log('Irrigation:', active ? 'ON' : 'OFF');
  }, []);

  const sendCommand = useCallback((cmd) => {
    console.log('Commande:', cmd);
  }, []);

  return (
    <div className="app-wrapper">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <main className={`main-content ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Menu">
          <span></span><span></span><span></span>
        </button>

        {activePage === 'dashboard' && (
          <Dashboard
            btConnected={btConnected}
            btStatus={btStatus}
            sensorData={sensorData}
            sendCommand={sendCommand}
            toggleIrrigation={toggleIrrigation}
          />
        )}
        {activePage === 'capteurs' && <Capteurs />}
        {activePage === 'reporting' && <Reporting />}

        {activePage === 'bluetooth' && (
          <div className="page-container">
            <header className="dash-header">
              <div>
                <h1 className="page-title">Console Bluetooth (HC-05)</h1>
                <p className="page-subtitle">Données reçues de l'Arduino</p>
              </div>
              <div className={`bt-status-badge ${btConnected ? 'bt-connected' : 'bt-disconnected'}`}>
                {btConnected ? '✅ Connecté' : '❌ Hors ligne'}
              </div>
            </header>
            <div className="panel console-panel">
              <div className="panel-header"><h3>Dernières données</h3></div>
              <div className="console-output">
                {sensorData ? (
                  <pre style={{ color: '#00d4aa', fontSize: '0.85rem' }}>
                    {JSON.stringify(sensorData, null, 2)}
                  </pre>
                ) : (
                  <p className="empty-msg">En attente de données... (lancez node server.js)</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activePage === 'historique' && (
          <div className="page-placeholder">
            <h2>Historique</h2>
            <p>Données historiques des capteurs.</p>
          </div>
        )}
      </main>

      <Chatbot />
    </div>
  );
}

export default App;