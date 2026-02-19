const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const fs = require('fs');
const path = require('path');

const BLUETOOTH_PORT = process.env.BT_PORT || 'COM8';
const BAUD_RATE = 9600;
const DATA_FILE = path.join(__dirname, 'data_storage.json'); // Hors du dossier watched

const http = require('http');

// Serveur API simple pour éviter que React ne surveille le fichier
const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.url === '/api/data') {
        try {
            const data = fs.readFileSync(DATA_FILE, 'utf8');
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(data);
        } catch (e) {
            res.writeHead(500);
            res.end(JSON.stringify({ error: "No data" }));
        }
    } else {
        res.writeHead(404);
        res.end();
    }
});

server.listen(8081, () => {
    console.log('✅ API de données prête sur http://localhost:8081/api/data');
});

let reconnectTimer = null;

function connectBluetooth() {
    clearTimeout(reconnectTimer);
    console.log(`🔵 Connexion Bluetooth sur ${BLUETOOTH_PORT}...`);

    const serialPort = new SerialPort({ path: BLUETOOTH_PORT, baudRate: BAUD_RATE, autoOpen: false });
    const parser = serialPort.pipe(new ReadlineParser({ delimiter: '\n' }));

    serialPort.open(err => {
        if (err) {
            console.error(`❌ Erreur: ${err.message}`);
            scheduleReconnect();
            return;
        }
        console.log(`✅ Bluetooth connecté sur ${BLUETOOTH_PORT}`);
    });

    parser.on('data', line => {
        const raw = line.trim();
        if (!raw) return;
        console.log(`📡 Arduino → "${raw}"`);

        const data = parseLine(raw);
        if (data) {
            const json = { ...data, connected: true, timestamp: new Date().toISOString() };
            fs.writeFileSync(DATA_FILE, JSON.stringify(json));
            console.log(`💾 Sauvegardé:`, json);
        }
    });

    serialPort.on('error', err => {
        console.error('❌ Erreur série:', err.message);
        scheduleReconnect();
    });

    serialPort.on('close', () => {
        console.warn('⚠️  Port fermé');
        scheduleReconnect();
    });
}

function parseLine(raw) {
    if (raw.startsWith('{')) {
        try { return JSON.parse(raw); } catch { }
    }
    if (raw.includes(':')) {
        const obj = {};
        raw.split(',').forEach(pair => {
            const idx = pair.indexOf(':');
            if (idx === -1) return;
            const k = pair.slice(0, idx).trim().toLowerCase();
            const v = parseFloat(pair.slice(idx + 1).trim());
            if (!isNaN(v)) obj[k] = v;
        });
        if (Object.keys(obj).length > 0) return obj;
    }
    const parts = raw.split(',');
    if (parts.length >= 2 && !isNaN(parseFloat(parts[0]))) {
        const keys = ['temp', 'hum', 'water', 'flow', 'pressure', 'ph'];
        const obj = {};
        keys.forEach((k, i) => { const v = parseFloat(parts[i]); if (!isNaN(v)) obj[k] = v; });
        return obj;
    }
    return null;
}

function scheduleReconnect() {
    console.log('🔄 Reconnexion dans 5s...');
    reconnectTimer = setTimeout(connectBluetooth, 5000);
}

// Fichier JSON initial
fs.writeFileSync(DATA_FILE, JSON.stringify({ connected: false, timestamp: new Date().toISOString() }));
console.log(`📁 Fichier JSON : ${DATA_FILE}`);

connectBluetooth();

process.on('SIGINT', () => {
    console.log('\n🛑 Arrêt...');
    process.exit(0);
});