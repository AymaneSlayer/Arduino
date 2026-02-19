/*
 * ============================================
 *  TEST CAPTEUR LDR - Photosensor
 *  ESP32 - Lecture analogique sur GPIO34
 *  Affichage dans le Moniteur Série
 * ============================================
 *
 *  BRANCHEMENT :
 *  3.3V ──[LDR]──┬── GPIO34
 *                │
 *              [10kΩ]
 *                │
 *               GND
 */

// ── Pin ──────────────────────────────────────
const int LDR_PIN = 34;       // GPIO34 (ADC1_CH6) - INPUT ONLY

// ── Paramètres ADC ───────────────────────────
const int ADC_MAX       = 4095;   // ESP32 : ADC 12 bits (0-4095)
const int ADC_REF_MV    = 3300;   // Tension de référence en mV (3.3V)

// ── Intervalle de lecture ────────────────────
const unsigned long INTERVAL_MS = 1000; // Lecture toutes les 1 seconde

unsigned long lastReadTime = 0;

// ─────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println("========================================");
  Serial.println("   TEST LDR - Photosensor ESP32");
  Serial.println("========================================");
  Serial.println("Pin       : GPIO34");
  Serial.println("ADC       : 12 bits (0 - 4095)");
  Serial.println("Ref       : 3.3V");
  Serial.println("Intervalle: 1 seconde");
  Serial.println("----------------------------------------");
  Serial.println("Branchement :");
  Serial.println("  3.3V --[LDR]--+-- GPIO34");
  Serial.println("                |");
  Serial.println("              [10kΩ]");
  Serial.println("                |");
  Serial.println("               GND");
  Serial.println("========================================");
  Serial.println();
  Serial.printf("%-10s %-10s %-12s %-15s\n",
                "Brut", "Tension(mV)", "Luminosite%", "Etat");
  Serial.println("--------------------------------------------------");
}

// ─────────────────────────────────────────────
void loop() {
  unsigned long now = millis();

  if (now - lastReadTime >= INTERVAL_MS) {
    lastReadTime = now;

    // 1. Lecture brute ADC (moyenne sur 10 échantillons pour stabilité)
    long sum = 0;
    for (int i = 0; i < 10; i++) {
      sum += analogRead(LDR_PIN);
      delay(5);
    }
    int rawValue = sum / 10;

    // 2. Conversion en tension (mV)
    int tensionMV = (rawValue * ADC_REF_MV) / ADC_MAX;

    // 3. Conversion en pourcentage de luminosité
    //    Plus la valeur brute est haute → plus c'est lumineux
    //    (avec diviseur : lumière forte = résistance LDR faible = tension haute)
    float luminositePct = (rawValue * 100.0) / ADC_MAX;

    // 4. Interprétation qualitative
    String etat;
    if (luminositePct >= 80) {
      etat = "Tres lumineux";
    } else if (luminositePct >= 60) {
      etat = "Lumineux";
    } else if (luminositePct >= 40) {
      etat = "Moyen";
    } else if (luminositePct >= 20) {
      etat = "Sombre";
    } else {
      etat = "Tres sombre";
    }

    // 5. Affichage formaté dans le Moniteur Série
    Serial.printf("%-10d %-10d %-12.1f %-15s\n",
                  rawValue, tensionMV, luminositePct, etat.c_str());
  }
}
