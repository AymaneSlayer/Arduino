import React, { useState, useEffect } from 'react';
import Sidebar from './sidebar';
import Dashboard from './dashboard';
import Capteurs from './Capteurs';
import Reporting from './Reporting';
import Historique from './historique';
import Chatbot from './Chatbot';
import './style.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ── Données Arduino (Polling JSON) ──
  const [sensorData, setSensorData] = useState(null);
  const [btConnected, setBtConnected] = useState(false);
  const [btStatus, setBtStatus] = useState('En attente — lancez node server.js');

  // ── Lecture du fichier data.json toutes les 10 secondes ──
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('http://localhost:8081/api/data');
        if (!res.ok) throw new Error('API non répondue');
        const data = await res.json();
        setBtConnected(data.connected === true);
        setBtStatus(data.connected ? 'Bluetooth HC-05 connecté' : 'En attente Bluetooth...');
        setSensorData(data);
      } catch (e) {
        setBtConnected(false);
        setBtStatus('Lancez node server.js pour démarrer');
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleIrrigation = (active) => {
    console.log('Irrigation:', active ? 'ON' : 'OFF');
  };

  const sendCommand = (cmd) => {
    console.log('Commande:', cmd);
  };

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
        <button
          className="menu-toggle"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Menu"
        >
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
        {activePage === 'historique' && <Historique />}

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
              <div className="panel-header">
                <h3>Dernières données (JSON)</h3>
              </div>
              <div className="console-output">
                {sensorData ? (
                  <pre style={{ color: '#00d4aa', fontSize: '0.85rem' }}>
                    {JSON.stringify(sensorData, null, 2)}
                  </pre>
                ) : (
                  <p className="empty-msg">En attente de données... (veuillez lancer le serveur Bluetooth)</p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Chatbot />
    </div>
  );
}

export default App;