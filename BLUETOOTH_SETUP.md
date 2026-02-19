# 🔵 Guide — Connexion Bluetooth HC-05 → Node.js → React

## Architecture

```
Arduino (HC-05)
    │  Bluetooth RF
    ▼
server.js (Node.js)   ← port série natif (serialport)
    │  WebSocket ws://localhost:8080
    ▼
React Dashboard       ← données capteurs en temps réel
```

---

## 1. Appairer le HC-05 sur Windows

1. Aller dans **Paramètres → Bluetooth → Ajouter un appareil**
2. Sélectionner **HC-05** (ou le nom de votre module)
3. Code PIN par défaut : **1234** ou **0000**
4. Ouvrir le **Gestionnaire de périphériques** → Ports (COM & LPT)
5. Repérer le port **COM** assigné au HC-05 (ex: COM4)

---

## 2. Configurer le serveur

Editer `server.js` ligne 26 :
```js
const BLUETOOTH_PORT = 'COM4'; // ← Mettez votre port ici
```

Ou utiliser une variable d'environnement :
```bash
BT_PORT=COM4 node server.js
```

---

## 3. Format des données Arduino

### Option A — JSON (recommandé)
```cpp
// Dans le loop() de l'Arduino
StaticJsonDocument<128> doc;
doc["hum"]      = humiditySoil;     // % humidité sol
doc["temp"]     = temperature;       // °C
doc["water"]    = waterLevel;        // % réservoir
doc["flow"]     = flowRate;          // L/s
doc["pressure"] = pressure;          // bar
doc["ph"]       = phValue;           // pH eau

serializeJson(doc, Serial);
Serial.println();  // IMPORTANT : '\n' termine la ligne
```

### Option B — CSV simple
```cpp
// Format : hum,temp,water,flow,pressure,ph
Serial.print(humiditySoil);    Serial.print(',');
Serial.print(temperature);     Serial.print(',');
Serial.print(waterLevel);      Serial.print(',');
Serial.print(flowRate);        Serial.print(',');
Serial.print(pressure);        Serial.print(',');
Serial.println(phValue);       // '\n' termine
```

### Commandes reçues de l'app
```cpp
void loop() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "IRRIGATE_ON")  { /* activer pompe */ }
    if (cmd == "IRRIGATE_OFF") { /* arrêter pompe */ }
  }
}
```

---

## 4. Démarrer

### En développement (2 terminaux séparés)

**Terminal 1 — Serveur Bluetooth :**
```bash
node server.js
```

**Terminal 2 — Application React :**
```bash
npm start
```

### Ou tout en une commande
```bash
npm run dev
```

---

## 5. Vérification

- Ouvrir `http://localhost:3000`
- Le badge **"Bluetooth OK"** doit s'afficher en vert dans le dashboard
- Les valeurs des capteurs se mettent à jour en temps réel

---

## Dépannage

| Problème | Solution |
|----------|----------|
| `Error: Access denied, cannot open COM3` | Le port est utilisé par un autre programme (ex: Arduino IDE → fermer le moniteur série) |
| Badge rouge "Bluetooth hors ligne" | Vérifier que `node server.js` est bien démarré |
| Mauvais port COM | Vérifier dans Gestionnaire de périphériques → Ports (COM) |
| Données non reçues | Vérifier le baud rate (9600 par défaut) |
