import pptxgen from 'pptxgenjs';
import fs from 'fs';
import path from 'path';

interface SlideData {
  number: number;
  title: string;
  category: string;
  bullets: string[];
  metrics?: { label: string; value: string }[];
  highlight: string;
  speakerNotes: string;
}

const SLIDES: SlideData[] = [
  {
    number: 1,
    category: 'Vision & Positionnement',
    title: 'Job Matcher Suisse — PRD Exécutif',
    highlight: 'Plateforme SaaS de matching strict à 100%, dossiers 3 volets et conformité ORP en Romandie',
    bullets: [
      'Ancrage territorial exclusif : Canton de Vaud et bassin lémanique (rayon 20-30 km)',
      'Élimination radicale des intermédiaires : 100% entreprises directes',
      'Posture salariale helvétique : Option C (« Salaire à discuter lors des entretiens »)',
      'Conformité réglementaire suisse : nLPD, LACI Vaud et QR-Factures SIX Interbank'
    ],
    metrics: [
      { label: 'Ciblage Vaud', value: '20-30 km' },
      { label: 'Exigence de match', value: '100% Strict' },
      { label: 'Intermédiaires', value: '0% Exclus' }
    ],
    speakerNotes:
      'Bienvenue dans la présentation exécutive du PRD de Job Matcher Suisse. Cette solution SaaS répond aux spécificités uniques du marché du travail romand en combinant IA générative multimodale et conformité suisse.'
  },
  {
    number: 2,
    category: 'Problématique Marché',
    title: 'Les 4 Angles Morts du Recrutement en Suisse Romande',
    highlight: 'Pourquoi les agrégateurs généralistes échouent auprès des cadres et demandeurs d’emploi suisses',
    bullets: [
      'Saturation des cabinets : Plus de 45% des offres sont des mandats intermédiaires ou annonces fantômes.',
      'Complexité des dossiers suisses : Les RH exigent un dossier 3 volets (CV ciblé, lettre structurée, email).',
      'Pression administrative ORP : Risque de jours de pénalité de caisse chômage sans preuves recevables.',
      'Culture de l’entretien helvétique : Nécessité de maîtriser le consensus, la structure STAR et la discrétion.'
    ],
    metrics: [
      { label: 'Offres intermédiaires', value: '45% polluées' },
      { label: 'Temps perdu/semaine', value: '15 heures' },
      { label: 'Pénalités évitées', value: 'Jusqu\'à 15 jours' }
    ],
    speakerNotes:
      'Le marché suisse ne tolère pas les candidatures génériques en masse. Chaque candidature doit être chirurgicale, documentée pour l\'ORP et adressée directement au bon décideur.'
  },
  {
    number: 3,
    category: 'Personas Cibles',
    title: 'Personas & Marché Adressable (TAM / SAM)',
    highlight: 'Trois profils d’utilisateurs clés en quête d’excellence opérationnelle',
    bullets: [
      'Marc (Cadre supérieur en transition, 42 ans, Lausanne) : Recherche des opportunités à fort impact sans intermédiaires.',
      'Sarah (Bénéficiaire ORP, 34 ans, Morges) : A besoin de conformité LACI irréprochable et de justification mensuelle certifiée.',
      'Alexandre (Ingénieur EPFL, 28 ans, Ecublens) : Vise les leaders technologiques et industriels du canton (Logitech, BCV, Nestlé).'
    ],
    metrics: [
      { label: 'Bassin Lémanique', value: '380k Actifs' },
      { label: 'Demandeurs Vaud', value: '22k Inscrits' },
      { label: 'Cadres & Experts', value: '65% Cibles' }
    ],
    speakerNotes:
      'Nos trois personas partagent le besoin d\'un filtre intransigeant. Ils ne veulent plus postuler à des offres non pertinentes mais convertir chaque démarche en entretien.'
  },
  {
    number: 4,
    category: 'Architecture Technique',
    title: 'Architecture Logicielle & Sécurité des Données',
    highlight: 'Stack moderne haute disponibilité, IA Gemini 3.8 Flash & Cloud Firestore Multi-Tenant',
    bullets: [
      'Frontend : React 19, TypeScript, Tailwind CSS, jsPDF, PWA Offline-First.',
      'Backend : Node.js Express API Proxy sécurisé avec isolation des clés d’environnement.',
      'IA Multimodale : Google Gemini 3.8 Flash SDK pour l’analyse de documents et le coaching.',
      'Persistance : Google Cloud Firestore multi-tenant avec règles de sécurité et circuit breaker de quota.'
    ],
    metrics: [
      { label: 'Temps de build', value: '1.4 s' },
      { label: 'Disponibilité PWA', value: '100% Offline' },
      { label: 'Chiffrement', value: 'SSL 256-bit' }
    ],
    speakerNotes:
      'L\'architecture logicielle respecte les normes les plus strictes de la nouvelle nLPD suisse : isolation totale par utilisateur, aucun partage tiers et fonctionnement local-first garanti.'
  },
  {
    number: 5,
    category: 'Modules 1 & 2',
    title: 'Profil Maître & Moteur de Scoring Strict à 100%',
    highlight: 'Le cœur algorithmique : parsing multimodal et filtrage territorial vaudois',
    bullets: [
      'Parsing CV intelligent : Ingestion de PDF et Word avec structuration des compétences et diplômes.',
      'Rayon kilométrique strict : 20-30 km autour de Lausanne (Lausanne, Morges, Vevey, Montreux, Yverdon, Nyon).',
      'Élimination d’office : Détection des cabinets (Hays, Page, etc.) et des contraintes de nationalité exclusive.',
      'Posture salariale suisse : Préconisation systématique de l’Option C pour préserver la marge de négociation.'
    ],
    metrics: [
      { label: 'Précision de scoring', value: '100% Étalonné' },
      { label: 'Rayon géographique', value: '20-30 km' },
      { label: 'Gain de pertinence', value: '+300%' }
    ],
    speakerNotes:
      'Le moteur de scoring ne laisse passer aucune offre approximative. Une offre à 100% correspond point par point au profil et garantit un employeur direct vérifié.'
  },
  {
    number: 6,
    category: 'Modules 3 & 4',
    title: 'Arbitrage Option B & Dossiers de Candidature 3 Volets',
    highlight: 'Apprentissage permanent et génération de dossiers certifiés suisses',
    bullets: [
      'Option B (85% à 99%) : Diagnostic des compétences manquantes avec question d’arbitrage interactive.',
      'Apprentissage continu : La compétence validée s’intègre à la mémoire permanente du Profil Maître.',
      'Volet 1 : CV Ciblé Suisse mettant en avant les exigences précises de l’employeur.',
      'Volet 2 : Lettre de motivation suisse percutante (Vous / Moi / Nous) exportable en PDF officiel.',
      'Volet 3 : Email d’accompagnement RH avec lien mailto prêt à l’envoi.'
    ],
    metrics: [
      { label: 'Temps par dossier', value: '< 3 minutes' },
      { label: 'Taux de réponse RH', value: '> 35%' },
      { label: 'Volets générés', value: '3 documents' }
    ],
    speakerNotes:
      'L\'Option B résout le problème classique des compétences acquises non explicites dans le CV. Une fois confirmée, la compétence enrichit le profil pour toutes les opportunités futures.'
  },
  {
    number: 7,
    category: 'Modules 5 & 6',
    title: 'Radar d’Offres Romandie & Simulateur d’Entretiens STAR',
    highlight: 'Veille proactive des portails carrières et entraînement tactique aux entretiens',
    bullets: [
      'Radar Direct Romandie : Scraping automatisé sur Jobup.ch, Indeed.ch et sites carrières romands.',
      'Dédoublonnage cryptographique : Empêche la redondance d’offres multi-diffusées.',
      'Simulateur d’entretiens IA : 5 questions contextuelles basées sur l’entreprise (consensus, salaire, intégrité).',
      'Débriefing STAR & Fiche PDF : Évaluation des forces, faiblesses et formulation d’une réponse modèle suisse.'
    ],
    metrics: [
      { label: 'Portails scannés', value: '100% Directs' },
      { label: 'Questions d\'entretien', value: '5 ciblées' },
      { label: 'Fiche antisèche', value: 'PDF A4 inclus' }
    ],
    speakerNotes:
      'Le candidat ne se contente pas de postuler : il s\'entraîne aux spécificités suisses avant l\'entretien pour maximiser son taux de conversion final.'
  },
  {
    number: 8,
    category: 'Modules 7 & 8',
    title: 'Journal Officiel ORP / LACI Vaud & Rapport Matinal 8h00',
    highlight: 'Sérénité administrative totale pour les demandeurs d’emploi vaudois',
    bullets: [
      'Registre ORP conforme LACI : Enregistrement de chaque démarche (date, entreprise, canal, statut).',
      'Export PDF Officiel A4 Paysage : Mise en page standardisée conforme aux formulaires cantonaux vaudois.',
      'Export Tableur CSV : Permet l’archivage personnel ou l’envoi dématérialisé au conseiller.',
      'Rapport Exécutif 8h00 : Synthèse matinale des actions prioritaires, relances et arbitrages.'
    ],
    metrics: [
      { label: 'Conformité LACI', value: '100% Officielle' },
      { label: 'Format d\'export', value: 'A4 Paysage' },
      { label: 'Heure du rituel', value: '08h00' }
    ],
    speakerNotes:
      'Le Journal ORP est un atout concurrentiel majeur. Il transforme une corvée administrative anxiogène en un tableau de bord valorisant validé sans discussion par les conseillers ORP.'
  },
  {
    number: 9,
    category: 'Module 9 : Monétisation',
    title: 'Tunnel de Vente & Tarification en Francs Suisses (CHF)',
    highlight: 'Un funnel de vente à haute conversion structuré en 4 étapes transparentes',
    bullets: [
      'Étape 1 : Choix de la formule avec Calculateur de Rentabilité (ROI) interactif et avis clients.',
      'Étape 2 : Coordonnées de facturation suisse et option d’attestation fiscale vaudoise.',
      'Étape 3 : Passerelle de paiement sécurisée (Carte, Twint, Apple Pay ou QR-Facture SIX).',
      'Étape 4 : Activation VIP instantanée et téléchargement des quittances fiscales officielles.'
    ],
    metrics: [
      { label: 'Standard Vaud', value: 'CHF 39.-/m' },
      { label: 'Pro Élite VIP', value: 'CHF 69.-/m' },
      { label: 'Remise Annuelle', value: '-20% (2 mois)' }
    ],
    speakerNotes:
      'Le tunnel de vente intègre un calculateur de ROI qui démontre qu\'un mois de chômage évité fait gagner jusqu\'à CHF 9\'000.- brut, pour un coût mensuel net dérisoire.'
  },
  {
    number: 10,
    category: 'Cadre Légal & Fiscal',
    title: 'Fiscalité Vaudoise & Normes Bancaires SIX',
    highlight: 'Déductibilité fiscale intégrale et standard de paiement helvétique',
    bullets: [
      'Déductibilité d’impôts cantonaux : Factures déductibles selon l’art. 33 LIFD et art. 37 LI-VD (frais de formation et de recherche d’emploi).',
      'Quittance Fiscale PDF officielle : Émise avec TVA suisse de 8.1% et numéro IDE CHE-412.890.312 TVA.',
      'QR-Facture Suisse SIX : Génération automatique d’un bulletin de versement QR avec IBAN de la BCV.',
      'Sécurité & Confidentialité : Chiffrement 256 bits, pas de reconduction forcée, résiliation en 1 clic.'
    ],
    metrics: [
      { label: 'TVA Suisse', value: '8.1%' },
      { label: 'Déductibilité', value: '100% Légale' },
      { label: 'Norme QR', value: 'SIX Interbank' }
    ],
    speakerNotes:
      'La déductibilité fiscale cantonale vaudoise constitue un levier d\'acquisition puissant : le coût réel pour le candidat est réduit de près de 30% grâce à la déduction sur sa déclaration d\'impôt.'
  },
  {
    number: 11,
    category: 'Métriques & Objectifs',
    title: 'Indicateurs Clés de Performance (KPIs) du Produit',
    highlight: 'Des résultats mesurables pour le candidat et la viabilité du SaaS',
    bullets: [
      'Taux d’accès aux entretiens : Supérieur à 28% sur les candidatures 100% envoyées (vs 8% sur le marché).',
      'Temps moyen de constitution de dossier : Inférieur à 3 minutes pour le dossier 3 volets complet.',
      'Taux de conversion essai vers payant : Objectif de 14% grâce au tunnel de vente et au calculateur de ROI.',
      'Rétention mensuelle (Churn rate) : Inférieur à 5% par mois jusqu’à embauche effective.'
    ],
    metrics: [
      { label: 'Taux entretiens', value: '> 28%' },
      { label: 'Gain de temps', value: '-85%' },
      { label: 'Taux de conversion', value: '> 14%' }
    ],
    speakerNotes:
      'Ces indicateurs garantissent à la fois le succès professionnel immédiat des candidats inscrits et la profitabilité du modèle SaaS par abonnement récurrent en Francs Suisses.'
  },
  {
    number: 12,
    category: 'Roadmap & Conclusion',
    title: 'Roadmap Produit & Conclusion Exécutive',
    highlight: 'La référence incontournable de l’accélération de carrière en Suisse romande',
    bullets: [
      'Q1 2026 : Intégration de l’extension navigateur pour ingestion 1-clic depuis LinkedIn et Jobup.',
      'Q2 2026 : Extension aux cantons de Genève, Fribourg, Neuchâtel et Valais.',
      'Q3 2026 : Module B2B à destination des cabinets d’outplacement et des services cantonaux de l’emploi.',
      'Conclusion : Job Matcher Suisse combine rigueur suisse, intelligence artificielle et design épuré.'
    ],
    metrics: [
      { label: 'Marché Romand', value: '7 Cantons' },
      { label: 'Statut du projet', value: 'Production Prête' },
      { label: 'Note moyenne', value: '4.9 / 5' }
    ],
    speakerNotes:
      'Job Matcher Suisse est aujourd\'hui une application complète, robuste et prête pour le déploiement commercial à grande échelle dans le canton de Vaud et toute la Romandie.'
  }
];

async function generate() {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = 'Job Matcher Suisse — PRD Exécutif';
  pptx.author = 'Job Matcher Suisse Sàrl';
  pptx.company = 'Job Matcher Suisse Sàrl (Lausanne)';

  SLIDES.forEach(s => {
    const slide = pptx.addSlide();
    slide.background = { color: '0F172A' }; // Dark slate

    // Category Tag
    slide.addText(`🇨🇭  ${s.category.toUpperCase()}`, {
      x: 0.8,
      y: 0.5,
      w: 8.0,
      h: 0.35,
      fontSize: 10,
      bold: true,
      color: 'EF4444',
      fontFace: 'Helvetica'
    });

    // Slide Title
    slide.addText(s.title, {
      x: 0.8,
      y: 0.9,
      w: 11.0,
      h: 0.7,
      fontSize: 22,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Helvetica'
    });

    // Highlight Subtitle
    slide.addText(s.highlight, {
      x: 0.8,
      y: 1.6,
      w: 11.5,
      h: 0.5,
      fontSize: 13,
      italic: true,
      color: '94A3B8',
      fontFace: 'Helvetica'
    });

    // Bullets container box
    const bulletsText = s.bullets.map(b => ({
      text: `${b}\n`,
      options: {
        bullet: true,
        fontSize: 12,
        color: 'E2E8F0',
        fontFace: 'Helvetica',
        paraSpaceAfter: 10
      }
    }));

    slide.addText(bulletsText, {
      x: 0.8,
      y: 2.3,
      w: 7.8,
      h: 3.8
    });

    // Metrics sidebar cards (if available)
    if (s.metrics && s.metrics.length > 0) {
      s.metrics.forEach((m, idx) => {
        const cardY = 2.4 + idx * 1.2;
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 9.0,
          y: cardY,
          w: 3.5,
          h: 1.0,
          fill: { color: '1E293B' },
          line: { color: '334155', width: 1 }
        });
        slide.addText(m.value, {
          x: 9.2,
          y: cardY + 0.15,
          w: 3.1,
          h: 0.45,
          fontSize: 16,
          bold: true,
          color: 'EF4444',
          fontFace: 'Helvetica'
        });
        slide.addText(m.label, {
          x: 9.2,
          y: cardY + 0.55,
          w: 3.1,
          h: 0.35,
          fontSize: 9.5,
          color: '94A3B8',
          fontFace: 'Helvetica'
        });
      });
    }

    // Footer Bar
    slide.addText('Job Matcher Suisse • Product Requirements Document (PRD)', {
      x: 0.8,
      y: 6.8,
      w: 8.0,
      h: 0.3,
      fontSize: 9,
      color: '64748B',
      fontFace: 'Helvetica'
    });
    slide.addText(`Slide ${s.number} / ${SLIDES.length}`, {
      x: 10.5,
      y: 6.8,
      w: 2.0,
      h: 0.3,
      fontSize: 9,
      align: 'right',
      color: '64748B',
      fontFace: 'Helvetica'
    });

    // Speaker Notes
    slide.addNotes(s.speakerNotes);
  });

  const publicOut = path.resolve('public/Job_Matcher_Suisse_PRD_Presentation.pptx');
  const rootOut = path.resolve('Job_Matcher_Suisse_PRD_Presentation.pptx');

  await pptx.writeFile({ fileName: publicOut });
  fs.copyFileSync(publicOut, rootOut);
  console.log('PPTX created at:', publicOut, 'and', rootOut);
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
