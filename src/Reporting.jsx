import React, { useState } from 'react';
import { jsPDF } from 'jspdf';

// ─── Données simulées (à remplacer par vos vraies données ESP8266) ───
const rapportData = {
  exploitation: 'Exploitation Falaki',
  semaine: 'Semaine du 10 au 16 Février 2026',
  generatedAt: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),

  resume: {
    etatGeneral: 'Bon',
    scoreIrrigation: 82,
    consommationTotale: 3240,
    economieEau: 18,
    arrosagesEffectues: 14,
    alertesTotal: 3,
  },

  capteurs: [
    { nom: 'Humidité Sol', valeur: 62, unite: '%', min: 45, max: 78, seuil: 30, statut: 'Normal' },
    { nom: 'Température Sol', valeur: 21, unite: '°C', min: 18, max: 27, seuil: 35, statut: 'Normal' },
    { nom: 'pH Sol', valeur: 7.1, unite: 'pH', min: 6.8, max: 7.4, seuil: 8.5, statut: 'Normal' },
    { nom: 'Température Air', valeur: 24, unite: '°C', min: 16, max: 32, seuil: 38, statut: 'Normal' },
    { nom: 'Humidité Air', valeur: 55, unite: '%', min: 40, max: 70, seuil: 20, statut: 'Normal' },
    { nom: 'Pluviomètre', valeur: 12, unite: 'mm', min: 0, max: 24, seuil: 5, statut: 'Alerte' },
    { nom: 'Débit Eau', valeur: 3.2, unite: 'L/s', min: 2.8, max: 4.1, seuil: 8, statut: 'Normal' },
    { nom: 'Niveau Réservoir', valeur: 78, unite: '%', min: 62, max: 95, seuil: 20, statut: 'Normal' },
  ],

  zones: [
    { nom: 'Zone A — Verger', humMoy: 68, arrosages: 4, duree: 45, litres: 920, etat: 'Optimal' },
    { nom: 'Zone B — Légumes', humMoy: 38, arrosages: 6, duree: 30, litres: 780, etat: 'Attention' },
    { nom: 'Zone C — Gazons', humMoy: 72, arrosages: 2, duree: 20, litres: 410, etat: 'Optimal' },
    { nom: 'Zone D — Serre', humMoy: 85, arrosages: 2, duree: 25, litres: 320, etat: 'Optimal' },
  ],

  arrosages: [
    { date: 'Lun 10 Fév', heure: '06:30', zone: 'Zone A', duree: 45, litres: 230 },
    { date: 'Lun 10 Fév', heure: '07:15', zone: 'Zone B', duree: 30, litres: 130 },
    { date: 'Mar 11 Fév', heure: '06:30', zone: 'Zone C', duree: 20, litres: 205 },
    { date: 'Mer 12 Fév', heure: '06:30', zone: 'Zone A', duree: 45, litres: 230 },
    { date: 'Jeu 13 Fév', heure: '06:30', zone: 'Zone B', duree: 30, litres: 130 },
    { date: 'Ven 14 Fév', heure: '06:30', zone: 'Zone D', duree: 25, litres: 160 },
  ],

  alertes: [
    { date: 'Mar 11 Fév', type: 'Attention', msg: 'Zone B : humidité sol faible (18%)' },
    { date: 'Jeu 13 Fév', type: 'Info', msg: 'Pluie détectée — arrosage automatique suspendu' },
    { date: 'Sam 15 Fév', type: 'Attention', msg: 'Niveau réservoir < 25%' },
  ],

  recommandations: [
    'Augmenter la fréquence d\'arrosage en Zone B (légumes) — humidité moyenne insuffisante (38%)',
    'Le pH du sol est stable (7.1) — aucun ajustement nécessaire cette semaine',
    'La pluie de mardi (12mm) a permis d\'économiser environ 18% d\'eau',
    'Vérifier le niveau du réservoir avant la semaine prochaine (actuellement 78%)',
    'Température maximale relevée : 32°C — surveiller l\'évapotranspiration en été',
  ],
};

// ─── Générateur PDF via jsPDF ────────────────────────────────
const generatePDF = async (data, setPdfLoading) => {
  setPdfLoading(true);
  try {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    const W = 210;
    const margin = 16;
    let y = 0;

    // ── Couleurs ──
    const TEAL = [0, 180, 145];
    const DARK = [15, 30, 50];
    const GRAY = [100, 120, 140];
    const LIGHT = [240, 246, 250];
    const RED = [220, 60, 60];
    const AMBER = [220, 150, 30];
    const GREEN = [30, 180, 100];

    // ── Header ──
    doc.setFillColor(...DARK);
    doc.rect(0, 0, W, 42, 'F');
    doc.setFillColor(...TEAL);
    doc.rect(0, 38, W, 4, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('RAPPORT HEBDOMADAIRE', margin, 16);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(180, 210, 220);
    doc.text('Système SmartIrrigué — Irrigation Intelligente', margin, 24);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.text(data.exploitation, margin, 32);
    doc.text(data.semaine, W - margin, 32, { align: 'right' });

    y = 52;

    // ── Score général ──
    doc.setFillColor(...LIGHT);
    doc.roundedRect(margin, y, W - margin * 2, 28, 3, 3, 'F');
    doc.setTextColor(...DARK);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('SYNTHÈSE GÉNÉRALE', margin + 6, y + 8);

    // Score
    const scoreColor = data.resume.scoreIrrigation >= 75 ? GREEN : data.resume.scoreIrrigation >= 50 ? AMBER : RED;
    doc.setFillColor(...scoreColor);
    doc.circle(W - margin - 15, y + 14, 11, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(`${data.resume.scoreIrrigation}%`, W - margin - 15, y + 16, { align: 'center' });
    doc.setFontSize(7);
    doc.text('SCORE', W - margin - 15, y + 22, { align: 'center' });

    doc.setTextColor(...DARK);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const stats = [
      `Consommation totale : ${data.resume.consommationTotale} L`,
      `Économie d'eau : ${data.resume.economieEau}%`,
      `Arrosages effectués : ${data.resume.arrosagesEffectues}`,
      `Alertes déclenchées : ${data.resume.alertesTotal}`,
    ];
    stats.forEach((s, i) => {
      const col = i < 2 ? margin + 6 : margin + 90;
      const row = i < 2 ? y + 14 + (i * 7) : y + 14 + ((i - 2) * 7);
      doc.setFillColor(...TEAL);
      doc.circle(col - 3, row - 1.5, 1.2, 'F');
      doc.setTextColor(...DARK);
      doc.text(s, col, row);
    });

    y += 36;

    // ── Section : Capteurs ──
    doc.setFillColor(...TEAL);
    doc.rect(margin, y, 4, 12, 'F');
    doc.setTextColor(...DARK);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('ÉTAT DES CAPTEURS', margin + 8, y + 8);
    y += 18;

    // Tableau capteurs
    const colW = [58, 22, 22, 22, 22, 30];
    const headers = ['Capteur', 'Valeur', 'Min', 'Max', 'Seuil', 'Statut'];
    doc.setFillColor(...DARK);
    doc.rect(margin, y, W - margin * 2, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    let xh = margin + 2;
    headers.forEach((h, i) => { doc.text(h, xh, y + 5.5); xh += colW[i]; });
    y += 8;

    data.capteurs.forEach((c, idx) => {
      const bg = idx % 2 === 0 ? [255, 255, 255] : LIGHT;
      doc.setFillColor(...bg);
      doc.rect(margin, y, W - margin * 2, 7, 'F');

      const sColor = c.statut === 'Alerte' ? RED : c.statut === 'Attention' ? AMBER : GREEN;
      doc.setTextColor(...DARK);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      let xc = margin + 2;
      [c.nom, `${c.valeur} ${c.unite}`, `${c.min}`, `${c.max}`, `${c.seuil}${c.unite}`].forEach((v, i) => {
        doc.text(String(v), xc, y + 5);
        xc += colW[i];
      });
      doc.setFillColor(...sColor);
      doc.roundedRect(xc - 2, y + 1.5, 24, 4, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.text(c.statut, xc + 10, y + 4.5, { align: 'center' });
      y += 7;
    });

    y += 8;

    // ── Section : Zones ──
    doc.setFillColor(...TEAL);
    doc.rect(margin, y, 4, 12, 'F');
    doc.setTextColor(...DARK);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('ZONES D\'IRRIGATION', margin + 8, y + 8);
    y += 18;

    const zColW = [55, 25, 25, 25, 25, 25];
    const zHeaders = ['Zone', 'Hum. moy.', 'Arrosages', 'Durée', 'Litres', 'État'];
    doc.setFillColor(...DARK);
    doc.rect(margin, y, W - margin * 2, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    let xzh = margin + 2;
    zHeaders.forEach((h, i) => { doc.text(h, xzh, y + 5.5); xzh += zColW[i]; });
    y += 8;

    data.zones.forEach((z, idx) => {
      const bg = idx % 2 === 0 ? [255, 255, 255] : LIGHT;
      doc.setFillColor(...bg);
      doc.rect(margin, y, W - margin * 2, 7, 'F');
      const eColor = z.etat === 'Optimal' ? GREEN : z.etat === 'Attention' ? AMBER : RED;
      doc.setTextColor(...DARK);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      let xz = margin + 2;
      [z.nom, `${z.humMoy}%`, `${z.arrosages}x`, `${z.duree} min`, `${z.litres} L`].forEach((v, i) => {
        doc.text(String(v), xz, y + 5);
        xz += zColW[i];
      });
      doc.setFillColor(...eColor);
      doc.roundedRect(xz - 2, y + 1.5, 22, 4, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.text(z.etat, xz + 9, y + 4.5, { align: 'center' });
      y += 7;
    });

    y += 8;

    // ── Section : Alertes ──
    doc.setFillColor(...TEAL);
    doc.rect(margin, y, 4, 12, 'F');
    doc.setTextColor(...DARK);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('ALERTES DE LA SEMAINE', margin + 8, y + 8);
    y += 18;

    data.alertes.forEach((a, idx) => {
      const aColor = a.type === 'Attention' ? AMBER : a.type === 'Critique' ? RED : TEAL;
      const bg = idx % 2 === 0 ? [255, 255, 255] : LIGHT;
      doc.setFillColor(...bg);
      doc.rect(margin, y, W - margin * 2, 7, 'F');
      doc.setFillColor(...aColor);
      doc.rect(margin, y, 3, 7, 'F');
      doc.setTextColor(...GRAY);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text(a.date, margin + 5, y + 5);
      doc.setFillColor(...aColor);
      doc.roundedRect(margin + 32, y + 1.5, 18, 4, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(6.5);
      doc.text(a.type, margin + 41, y + 4.5, { align: 'center' });
      doc.setTextColor(...DARK);
      doc.setFontSize(8);
      doc.text(a.msg, margin + 54, y + 5);
      y += 7;
    });

    y += 10;

    // ── Recommandations ──
    doc.setFillColor(...TEAL);
    doc.rect(margin, y, 4, 12, 'F');
    doc.setTextColor(...DARK);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('RECOMMANDATIONS POUR L\'AGRICULTEUR', margin + 8, y + 8);
    y += 18;

    data.recommandations.forEach((r, i) => {
      doc.setFillColor(...TEAL);
      doc.circle(margin + 3, y + 1.5, 2.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text(String(i + 1), margin + 3, y + 2.2, { align: 'center' });

      doc.setTextColor(...DARK);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(r, W - margin * 2 - 12);
      doc.text(lines, margin + 9, y + 2);
      y += lines.length * 5.5 + 3;
    });

    // ── Footer ──
    y = 285;
    doc.setFillColor(...LIGHT);
    doc.rect(0, y, W, 12, 'F');
    doc.setFillColor(...TEAL);
    doc.rect(0, y, W, 1, 'F');
    doc.setTextColor(...GRAY);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Généré le ${data.generatedAt} — SmartIrrigué © 2026`, margin, y + 7);
    doc.text(`${data.exploitation} — Rapport Confidentiel`, W - margin, y + 7, { align: 'right' });

    doc.save(`rapport-irrigation-${new Date().toISOString().slice(0, 10)}.pdf`);
  } catch (err) {
    console.error('Erreur PDF:', err);
    alert('Erreur lors de la génération du PDF. Vérifiez votre connexion internet.');
  }
  setPdfLoading(false);
};

// ─── Composant principal Reporting ───────────────────────────
const Reporting = () => {
  const [pdfLoading, setPdfLoading] = useState(false);
  const d = rapportData;

  const scoreColor = d.resume.scoreIrrigation >= 75 ? '#00d4aa'
    : d.resume.scoreIrrigation >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="dashboard">

      {/* Header */}
      <header className="dash-header">
        <div>
          <h1 className="page-title">Reporting</h1>
          <p className="page-subtitle">Rapport hebdomadaire — {d.semaine}</p>
        </div>
        <div className="dash-header-right">
          <button
            className="irrig-btn"
            onClick={() => generatePDF(d, setPdfLoading)}
            disabled={pdfLoading}
            style={{ gap: 10 }}
          >
            {pdfLoading ? (
              <>
                <span className="pdf-spinner" />
                Génération...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Télécharger le PDF
              </>
            )}
          </button>
        </div>
      </header>

      {/* Score général */}
      <div className="report-score-banner">
        <div className="report-score-left">
          <div className="score-circle" style={{ '--score-color': scoreColor }}>
            <svg viewBox="0 0 100 100" width="90" height="90">
              <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
              <circle cx="50" cy="50" r="40" fill="none" stroke={scoreColor} strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - d.resume.scoreIrrigation / 100)}`}
                transform="rotate(-90 50 50)"
                style={{ transition: 'stroke-dashoffset 1s ease' }}
              />
              <text x="50" y="46" textAnchor="middle" fill="white" fontSize="18" fontWeight="700" fontFamily="inherit">
                {d.resume.scoreIrrigation}%
              </text>
              <text x="50" y="58" textAnchor="middle" fill={scoreColor} fontSize="8" fontFamily="inherit">
                SCORE
              </text>
            </svg>
          </div>
          <div>
            <p className="score-title">État général : <span style={{ color: scoreColor }}>{d.resume.etatGeneral}</span></p>
            <p className="score-sub">{d.exploitation} · {d.semaine}</p>
          </div>
        </div>

        <div className="report-kpis">
          {[
            { label: 'Consommation', val: `${d.resume.consommationTotale} L`, icon: '💧' },
            { label: 'Économie eau', val: `${d.resume.economieEau}%`, icon: '♻️' },
            { label: 'Arrosages', val: d.resume.arrosagesEffectues, icon: '🌿' },
            { label: 'Alertes', val: d.resume.alertesTotal, icon: '⚠️' },
          ].map((k, i) => (
            <div key={i} className="report-kpi-item">
              <span className="report-kpi-icon">{k.icon}</span>
              <span className="report-kpi-val">{k.val}</span>
              <span className="report-kpi-label">{k.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Deux colonnes */}
      <div className="report-grid">

        {/* Capteurs */}
        <div className="panel">
          <div className="panel-header">
            <h3>État des capteurs</h3>
            <span className="panel-tag">Moyenne hebdo</span>
          </div>
          <table className="report-table">
            <thead>
              <tr>
                <th>Capteur</th><th>Valeur</th><th>Seuil</th><th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {d.capteurs.map((c, i) => (
                <tr key={i}>
                  <td>{c.nom}</td>
                  <td className="td-mono">{c.valeur} {c.unite}</td>
                  <td className="td-mono td-muted">{c.seuil}{c.unite}</td>
                  <td>
                    <span className={`report-badge badge-${c.statut.toLowerCase()}`}>
                      {c.statut}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Zones */}
        <div className="panel">
          <div className="panel-header">
            <h3>Zones d'irrigation</h3>
            <span className="panel-tag">Cette semaine</span>
          </div>
          <table className="report-table">
            <thead>
              <tr>
                <th>Zone</th><th>Hum. moy.</th><th>Arrosages</th><th>Litres</th><th>État</th>
              </tr>
            </thead>
            <tbody>
              {d.zones.map((z, i) => (
                <tr key={i}>
                  <td>{z.nom}</td>
                  <td className="td-mono">{z.humMoy}%</td>
                  <td className="td-mono">{z.arrosages}x</td>
                  <td className="td-mono">{z.litres} L</td>
                  <td>
                    <span className={`report-badge badge-${z.etat.toLowerCase()}`}>
                      {z.etat}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Alertes */}
        <div className="panel">
          <div className="panel-header">
            <h3>Alertes de la semaine</h3>
            <span className="alert-count">{d.alertes.length}</span>
          </div>
          <ul className="alerts-list">
            {d.alertes.map((a, i) => (
              <li key={i} className={`alert-item alert-${a.type === 'Attention' ? 'warning' : 'info'}`}>
                <div className="alert-icon">{a.type === 'Attention' ? '⚠' : 'ℹ'}</div>
                <div className="alert-body">
                  <p>{a.msg}</p>
                  <span>{a.date}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Recommandations */}
        <div className="panel">
          <div className="panel-header">
            <h3>Recommandations</h3>
            <span className="panel-tag">Pour l'agriculteur</span>
          </div>
          <ul className="recommandations-list">
            {d.recommandations.map((r, i) => (
              <li key={i} className="recommandation-item">
                <span className="reco-num">{i + 1}</span>
                <p>{r}</p>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </div>
  );
};

export default Reporting;