#!/usr/bin/env node
/**
 * Générateur de pages HTML pour les 42 Hadiths de Nawawi
 *
 * Usage : node generate.js
 *
 * Lit : data/hadiths-nawawi.json
 * Produit : hadith-nawawi-XX-mindmap.html pour chaque hadith
 */

const fs = require('fs');
const path = require('path');

// ====================
// CONFIGURATION
// ====================

const INPUT_JSON = path.join(__dirname, 'data', 'hadiths-nawawi.json');
const OUTPUT_DIR = __dirname;

// ====================
// HELPERS
// ====================

/**
 * Formate le numéro du hadith sur 2 chiffres (1 -> "01")
 */
function formatNum(num) {
  return String(num).padStart(2, '0');
}

/**
 * Retourne le nom du fichier HTML pour un hadith donné
 */
function getFilename(num) {
  return `hadith-nawawi-${formatNum(num)}-mindmap.html`;
}

/**
 * Retourne la famille d'un hadith à partir du JSON
 */
function getFamille(data, famille_id) {
  return data.meta.familles.find(f => f.id === famille_id);
}

/**
 * Retourne le hadith précédent et suivant (pour la navigation)
 */
function getNavigation(data, numero) {
  const total = data.hadiths.length;
  const prev = numero > 1 ? numero - 1 : null;
  const next = numero < total ? numero + 1 : null;
  return { prev, next };
}

/**
 * Échappe les caractères HTML spéciaux dans une chaîne
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ====================
// GÉNÉRATEURS DE SECTIONS HTML
// ====================

/**
 * Génère le HTML pour une sous-section (contenu d'une section dépliable)
 */
function renderSousSection(sousSection, couleur) {
  let html = `      <div class="d-section">\n`;
  html += `        <h4 style="color:${couleur};">${sousSection.titre}</h4>\n`;

  if (sousSection.ayah) {
    html += `        <div class="ayah" style="border-right-color:${couleur};background:${couleur}15;">${sousSection.ayah}</div>\n`;
  }

  if (sousSection.texte) {
    html += `        <p>${sousSection.texte}</p>\n`;
  }

  html += `      </div>\n`;
  return html;
}

/**
 * Génère le HTML pour une section dépliable (bloc thématique)
 */
function renderSection(section, index) {
  let html = `<div class="block" id="section-${index}" onclick="tog(this)">\n`;
  html += `  <div class="b-header">\n`;
  html += `    <div class="b-icon" style="background:${section.couleur};">${index}</div>\n`;
  html += `    <div class="b-meta">\n`;
  html += `      <h3>${section.titre}</h3>\n`;
  html += `      <div class="bv">${section.meta || ''}</div>\n`;
  html += `      <div class="b-summary">${section.summary}</div>\n`;

  if (section.tags && section.tags.length > 0) {
    html += `      <div class="b-tags">\n`;
    section.tags.forEach((tag, i) => {
      const cls = i === 0 ? 'btag-theme' : 'btag-key';
      html += `        <span class="btag ${cls}">${tag}</span>\n`;
    });
    html += `      </div>\n`;
  }

  html += `    </div>\n`;
  html += `    <span class="b-arrow">▼</span>\n`;
  html += `  </div>\n`;
  html += `  <div class="b-detail">\n`;
  html += `    <div class="detail-inner">\n`;

  if (section.contenu && section.contenu.length > 0) {
    section.contenu.forEach(sousSection => {
      html += renderSousSection(sousSection, section.couleur);
    });
  }

  html += `    </div>\n`;
  html += `  </div>\n`;
  html += `</div>\n`;

  return html;
}

/**
 * Génère le HTML pour la biographie du rapporteur (style Zad)
 */
function renderBiographie(biographie, couleur) {
  if (!biographie) return '';

  let html = `<div class="biographie-card">\n`;
  html += `  <div class="biographie-header" style="background:${couleur};">\n`;
  html += `    <span class="biographie-icon">👤</span>\n`;
  html += `    <h3>Le rapporteur du hadith</h3>\n`;
  html += `  </div>\n`;
  html += `  <div class="biographie-body">\n`;
  html += `    <p>${biographie}</p>\n`;
  html += `  </div>\n`;
  html += `</div>\n`;

  return html;
}

/**
 * Génère le HTML pour le glossaire (style Zad)
 */
function renderGlossaire(glossaire, couleur) {
  if (!glossaire || glossaire.length === 0) return '';

  let html = `<div class="glossaire-card">\n`;
  html += `  <div class="glossaire-header" style="background:${couleur};">\n`;
  html += `    <span class="glossaire-icon">📖</span>\n`;
  html += `    <h3>Explication du vocabulaire</h3>\n`;
  html += `  </div>\n`;
  html += `  <div class="glossaire-body">\n`;
  html += `    <dl class="glossaire-list">\n`;

  glossaire.forEach(entree => {
    html += `      <div class="glossaire-entry">\n`;
    html += `        <dt>\n`;
    html += `          <span class="mot-ar">${entree.mot_ar}</span>\n`;
    html += `          <span class="mot-fr">${entree.mot_fr}</span>\n`;
    html += `        </dt>\n`;
    html += `        <dd>${entree.definition}</dd>\n`;
    html += `      </div>\n`;
  });

  html += `    </dl>\n`;
  html += `  </div>\n`;
  html += `</div>\n`;

  return html;
}

/**
 * Génère le HTML pour la liste des règles juridiques
 */
function renderRegles(regles, couleur) {
  if (!regles || regles.length === 0) return '';

  let html = `<div class="block" id="section-regles" onclick="tog(this)">\n`;
  html += `  <div class="b-header">\n`;
  html += `    <div class="b-icon" style="background:${couleur};">📋</div>\n`;
  html += `    <div class="b-meta">\n`;
  html += `      <h3>Règles juridiques extraites</h3>\n`;
  html += `      <div class="bv">Principes dégagés par les savants</div>\n`;
  html += `      <div class="b-summary">${regles.length} règles juridiques et principes sont extraits de ce hadith par les commentateurs.</div>\n`;
  html += `    </div>\n`;
  html += `    <span class="b-arrow">▼</span>\n`;
  html += `  </div>\n`;
  html += `  <div class="b-detail">\n`;
  html += `    <div class="detail-inner">\n`;
  html += `      <div class="d-section">\n`;
  html += `        <ul class="rules-list">\n`;
  regles.forEach(regle => {
    html += `          <li>${regle}</li>\n`;
  });
  html += `        </ul>\n`;
  html += `      </div>\n`;
  html += `    </div>\n`;
  html += `  </div>\n`;
  html += `</div>\n`;

  return html;
}

/**
 * Génère le HTML pour la grille mnémotechnique
 */
function renderMnemonique(mnemonique) {
  if (!mnemonique || mnemonique.length === 0) return '';

  let html = `<div class="mnemonic">\n`;
  html += `  <div class="mnemonic-card">\n`;
  html += `    <h3>🧠 Grille mnémotechnique</h3>\n`;
  html += `    <div class="m-grid">\n`;

  mnemonique.forEach(item => {
    html += `      <div class="m-item" style="border-color:${item.couleur};">\n`;
    html += `        <div class="m-num" style="color:${item.couleur};">${item.num}</div>\n`;
    html += `        <div class="m-label">${item.mot}<br>${item.desc || ''}</div>\n`;
    html += `        <div class="m-verses">${item.ref || ''}</div>\n`;
    html += `      </div>\n`;
  });

  html += `    </div>\n`;
  html += `  </div>\n`;
  html += `</div>\n`;

  return html;
}

/**
 * Génère le HTML de la navigation précédent/accueil/suivant
 */
function renderNavigation(prev, next) {
  let html = `<div class="nav-hadith">\n`;

  if (prev) {
    html += `  <a href="${getFilename(prev)}" class="nav-prev">← Hadith ${prev}</a>\n`;
  } else {
    html += `  <a href="index.html" class="nav-prev">← Liste des hadiths</a>\n`;
  }

  html += `  <a href="index.html" class="nav-home">Accueil</a>\n`;

  if (next) {
    html += `  <a href="${getFilename(next)}" class="nav-next">Hadith ${next} →</a>\n`;
  } else {
    html += `  <a href="index.html" class="nav-next">Fin du recueil →</a>\n`;
  }

  html += `</div>\n`;
  return html;
}

/**
 * Formate les sources en texte lisible
 */
function formatSources(sources) {
  if (!sources || sources.length === 0) return '';
  return sources
    .map(s => `${s.recueil} n°${s.numero}`)
    .join(' · ');
}

// ====================
// GÉNÉRATEUR PRINCIPAL
// ====================

/**
 * Génère le HTML complet d'une page hadith
 */
function generateHadithPage(hadith, data) {
  const famille = getFamille(data, hadith.famille_id);
  const couleurFamille = famille.couleur;
  const nav = getNavigation(data, hadith.numero);
  const sources = formatSources(hadith.sources);

  let html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="${couleurFamille}">
<meta name="description" content="Hadith ${hadith.numero} de Nawawi : ${hadith.titre_fr}. Cartographie interactive par l'Institut Miftah.">
<title>Hadith ${hadith.numero} — ${hadith.titre_fr} · Institut Miftah</title>
<link rel="icon" type="image/png" href="assets/logo.png">
<link rel="stylesheet" href="assets/styles.css">
</head>
<body>

<div class="site-header">
  <a href="index.html">
    <img src="assets/logo.png" alt="Institut Miftah" style="height:80px;">
  </a>
</div>

<div class="breadcrumb">
  <a href="index.html">Accueil</a> <span>›</span>
  <a href="index.html">40 Hadiths de Nawawi</a> <span>›</span>
  <span>Hadith ${hadith.numero}</span>
</div>

<div class="header">
  <div class="bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>
  <h1>Hadith <span>N°${hadith.numero}</span></h1>
  <div class="ar-title">${hadith.titre_ar}</div>
  <p class="sub">Rapporté par ${hadith.rapporteur} · <strong>${hadith.authenticite}</strong>${sources ? ' · ' + sources : ''}</p>
</div>

<div class="intro">
  <p>${hadith.intro}</p>
</div>

<div class="print-btn-wrap">
  <button onclick="window.print()" class="print-btn">Télécharger en PDF</button>
  <p class="print-note">Disponible sur ordinateur</p>
</div>

<!-- TEXTE PRINCIPAL DU HADITH -->
<div class="hadith-main">
  <div class="hadith-main-card" style="border-right-color:${couleurFamille};">
    <div class="ar-text">${hadith.texte_arabe}</div>
    <p class="fr-text">${hadith.texte_francais}</p>
    <p class="source"><strong>Source :</strong> ${sources}</p>
  </div>
</div>

`;

  // Biographie du rapporteur (style Zad)
  html += `<div class="biographie-glossaire">\n`;
  html += renderBiographie(hadith.biographie_rapporteur, couleurFamille);
  html += renderGlossaire(hadith.glossaire, couleurFamille);
  html += `</div>\n\n`;

  html += `<div class="sections">
`;

  // Sections thématiques
  if (hadith.sections && hadith.sections.length > 0) {
    hadith.sections.forEach((section, i) => {
      html += renderSection(section, i + 1);
    });
  }

  // Règles juridiques (en section dépliable supplémentaire)
  html += renderRegles(hadith.regles_juridiques, couleurFamille);

  html += `</div>

`;

  // Grille mnémotechnique
  html += renderMnemonique(hadith.mnemonique);

  // Navigation
  html += renderNavigation(nav.prev, nav.next);

  html += `
<div class="footer">
  <p>Cartographie de la Sunna · <a href="https://sunna.institutmiftah.com">sunna.institutmiftah.com</a><br>
  Un projet de l'<a href="https://institutmiftah.com">Institut Miftah</a> · 42 Hadiths de l'Imam al-Nawawī</p>
</div>

<script src="assets/script.js"></script>
</body>
</html>`;

  return html;
}

// ====================
// EXÉCUTION
// ====================

function main() {
  console.log('📖 Générateur de pages — 42 Hadiths de Nawawi');
  console.log('='.repeat(50));

  // Lire le JSON
  if (!fs.existsSync(INPUT_JSON)) {
    console.error(`❌ Fichier non trouvé : ${INPUT_JSON}`);
    process.exit(1);
  }

  const rawData = fs.readFileSync(INPUT_JSON, 'utf-8');
  let data;
  try {
    data = JSON.parse(rawData);
  } catch (err) {
    console.error(`❌ Erreur de parsing JSON : ${err.message}`);
    process.exit(1);
  }

  console.log(`✅ JSON chargé : ${data.hadiths.length} hadith(s) trouvé(s)\n`);

  // Générer chaque page
  let count = 0;
  data.hadiths.forEach(hadith => {
    try {
      const html = generateHadithPage(hadith, data);
      const filename = getFilename(hadith.numero);
      const outputPath = path.join(OUTPUT_DIR, filename);
      fs.writeFileSync(outputPath, html, 'utf-8');
      console.log(`  ✓ Hadith ${formatNum(hadith.numero)} → ${filename}`);
      count++;
    } catch (err) {
      console.error(`  ✗ Erreur sur hadith ${hadith.numero} : ${err.message}`);
    }
  });

  console.log('\n' + '='.repeat(50));
  console.log(`🎉 ${count} page(s) générée(s) avec succès`);
  console.log(`📁 Dossier : ${OUTPUT_DIR}`);
}

main();
