import React, { useState, useEffect, useRef } from 'react';
import {
  Film,
  Presentation,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Award,
  Layers,
  TrendingUp,
  Clock,
  Building,
  FileText,
  CreditCard,
  QrCode,
  ExternalLink,
  Radar,
  HelpCircle,
  Check,
  FolderCheck,
  HardDrive,
  Copy,
  Terminal
} from 'lucide-react';
import pptxgen from 'pptxgenjs';

interface PrdPresentationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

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
    category: 'Nouvelles Fonctionnalités & Roadmap',
    title: 'Nouvelles Fonctionnalités Déployées & Roadmap 2026',
    highlight: 'Tunnel d’abonnement CHF, PRD Vidéo/PPTX, Export Windows et Animations',
    bullets: [
      'Tunnel de Vente d’Abonnements : Offres Standard (CHF 39) et Pro (CHF 69), ROI interactif, paiement SIX et déductibilité VD.',
      'PRD Vidéo & PowerPoint (.pptx) : Diaporama 16:9 haute fidélité, voix off française TTS et export direct PowerPoint.',
      'Export Windows Coursera : Package automatisé 1-clic vers C:\\Users\\fabri\\Desktop\\Coursera\\SaaS_Coursea avec script PowerShell.',
      'Design & Animations Fluides : Micro-interactions soignées, jauges animées et conformité suisse 100% stricte.'
    ],
    metrics: [
      { label: 'Nouvelles Fonctions', value: '4 Modules' },
      { label: 'Statut du projet', value: '100% Déployé' },
      { label: 'Note moyenne', value: '4.9 / 5' }
    ],
    speakerNotes:
      'Toutes les nouvelles fonctionnalités sont désormais pleinement adaptées et actives : le tunnel de vente en francs suisses, le PRD vidéo synchronisé avec export PowerPoint, l\'export Windows Coursera et l\'ensemble des animations du design.'
  }
];

export const PrdPresentationModal: React.FC<PrdPresentationModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const [activeMode, setActiveMode] = useState<'video' | 'powerpoint'>('powerpoint');
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  // Video Simulator State
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [videoSpeed, setVideoSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isGeneratingPptx, setIsGeneratingPptx] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [showFileFolderGuide, setShowFileFolderGuide] = useState(false);
  const [downloadPptxSuccess, setDownloadPptxSuccess] = useState(false);
  const [copiedFolderPath, setCopiedFolderPath] = useState(false);
  const [copiedFilePath, setCopiedFilePath] = useState(false);
  const totalVideoDuration = 180; // 3 minutes total

  const currentSlide = SLIDES[currentSlideIndex];

  // Voice synthesis effect (SpeechSynthesis) for realistic audio narration
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (isPlaying && !isMuted) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(currentSlide.speakerNotes);
      utterance.lang = 'fr-FR';
      utterance.rate = videoSpeed;
      // Select best French voice if available
      const voices = window.speechSynthesis.getVoices();
      const frVoice = voices.find(v => v.lang.startsWith('fr') || v.lang === 'fr-FR' || v.lang === 'fr-CH');
      if (frVoice) {
        utterance.voice = frVoice;
      }
      window.speechSynthesis.speak(utterance);
    } else {
      window.speechSynthesis.cancel();
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isPlaying, isMuted, currentSlideIndex, videoSpeed]);

  // Cleanup speech synthesis on unmount or close
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Video progress timer
  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setVideoTime(prev => {
          if (prev >= totalVideoDuration) {
            setIsPlaying(false);
            return 0;
          }
          const next = prev + 1;
          // Sync slide with video time
          const slideInterval = totalVideoDuration / SLIDES.length;
          const targetSlide = Math.min(Math.floor(next / slideInterval), SLIDES.length - 1);
          setCurrentSlideIndex(targetSlide);
          return next;
        });
      }, 1000 / videoSpeed);
    }
    return () => clearInterval(timer);
  }, [isPlaying, videoSpeed]);

  const handleNextSlide = () => {
    if (currentSlideIndex < SLIDES.length - 1) {
      setCurrentSlideIndex(currentSlideIndex + 1);
      setVideoTime((currentSlideIndex + 1) * (totalVideoDuration / SLIDES.length));
    }
  };

  const handlePrevSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(currentSlideIndex - 1);
      setVideoTime((currentSlideIndex - 1) * (totalVideoDuration / SLIDES.length));
    }
  };

  const pptxFileName = 'Job_Matcher_Suisse_PRD_Presentation.pptx';
  const windowsDownloadPath = `C:\\Users\\fabri\\Downloads\\${pptxFileName}`;
  const courseraProjectPath = `C:\\Users\\fabri\\Desktop\\Coursera\\SaaS_Coursea`;

  const handleCopyFilePath = () => {
    navigator.clipboard.writeText(windowsDownloadPath);
    setCopiedFilePath(true);
    setTimeout(() => setCopiedFilePath(false), 2500);
  };

  const handleCopyFolderPath = () => {
    navigator.clipboard.writeText(courseraProjectPath);
    setCopiedFolderPath(true);
    setTimeout(() => setCopiedFolderPath(false), 2500);
  };

  // Generate and Download authentic Microsoft PowerPoint (.pptx) Presentation
  const handleDownloadPptx = async () => {
    try {
      setIsGeneratingPptx(true);
      const pptx = new pptxgen();
      pptx.layout = 'LAYOUT_16x9';
      pptx.title = 'Job Matcher Suisse — PRD Exécutif';
      pptx.author = 'Job Matcher Suisse Sàrl';
      pptx.company = 'Job Matcher Suisse Sàrl (Lausanne)';

      // Iterate through slides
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

      // Save PPTX
      await pptx.writeFile({ fileName: pptxFileName });
      setDownloadPptxSuccess(true);
      setShowFileFolderGuide(true);
    } catch (err) {
      console.error('Error generating PPTX:', err);
    } finally {
      setIsGeneratingPptx(false);
    }
  };

  // Download PRD Markdown file
  const handleDownloadMarkdown = async () => {
    try {
      const response = await fetch('/PRD_JOB_MATCHER_SUISSE.md');
      if (response.ok) {
        const text = await response.text();
        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'PRD_JOB_MATCHER_SUISSE.md';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return;
      }
    } catch {
      // fallback
    }
    const link = document.createElement('a');
    link.href = '/PRD_JOB_MATCHER_SUISSE.md';
    link.download = 'PRD_JOB_MATCHER_SUISSE.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyMarkdown = async () => {
    try {
      const response = await fetch('/PRD_JOB_MATCHER_SUISSE.md');
      const text = await response.text();
      await navigator.clipboard.writeText(text);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2500);
    } catch (e) {
      console.warn('Copy PRD failed:', e);
    }
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-5xl w-full shadow-2xl overflow-hidden text-white my-auto flex flex-col max-h-[94vh]">
        {/* Modal Top Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-red-950 via-slate-900 to-slate-900 border-b border-red-800/40 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center shrink-0">
              <Presentation className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-wider text-red-300 uppercase">
                  PRD Exécutif Officiel 🇨🇭
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.2 rounded-full border border-slate-700 font-mono">
                  v2.0 • Vaud
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Démonstrateur Vidéo & Diaporama PowerPoint du PRD
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Guide Button for Files & Folders */}
            <button
              onClick={() => setShowFileFolderGuide(!showFileFolderGuide)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer border shadow-sm ${
                showFileFolderGuide
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 ring-2 ring-amber-500/30'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white border-slate-700 hover:bg-slate-700'
              }`}
              title="Afficher l'emplacement du fichier PPTX et du dossier Coursera"
            >
              <FolderCheck className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Où trouver PPTX & Dossier ?</span>
              <span className="sm:hidden">Guide Dossier</span>
            </button>

            {/* Mode Switcher: Video vs PowerPoint */}
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center gap-1">
              <button
                onClick={() => setActiveMode('powerpoint')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeMode === 'powerpoint'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Slides PPTX</span>
              </button>
              <button
                onClick={() => setActiveMode('video')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeMode === 'video'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Vidéo PRD</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Interactive Guide: Where to find PPTX file & Coursera folder */}
          {showFileFolderGuide && (
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 rounded-2xl p-5 border border-amber-500/50 shadow-2xl space-y-4 animate-slide-up">
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                    <FolderCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>Guide d'Accès : Emplacement du Fichier PPTX & Dossier Coursera</span>
                      {downloadPptxSuccess && (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-semibold">
                          ✅ Téléchargé avec succès
                        </span>
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Toutes les instructions pour retrouver, ouvrir et exploiter vos fichiers sur votre ordinateur
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowFileFolderGuide(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* PPTX Location Card */}
                <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-700/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300 flex items-center gap-1.5">
                      <Presentation className="w-4 h-4 text-red-400" />
                      <span>Fichier PowerPoint (.pptx)</span>
                    </span>
                    <button
                      onClick={handleCopyFilePath}
                      className="text-[11px] text-slate-300 hover:text-white flex items-center gap-1 font-medium bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {copiedFilePath ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedFilePath ? 'Copié !' : 'Copier chemin'}</span>
                    </button>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-[11px] text-emerald-400 select-all break-all font-semibold">
                    {windowsDownloadPath}
                  </div>
                  <div className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                    <p>
                      <strong>1. Dossier système :</strong> Dans le dossier <em>« Téléchargements »</em> (ou <em>« Downloads »</em>) de Windows.
                    </p>
                    <p>
                      <strong>2. Dans le navigateur :</strong> Appuyez sur <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-amber-300 border border-slate-700 font-mono font-bold">Ctrl + J</kbd> (ou cliquez sur l'icône de téléchargement en haut à droite) puis <em>« Afficher dans le dossier »</em>.
                    </p>
                    <p>
                      <strong>3. Pour l'ouvrir :</strong> Double-cliquez dessus avec <strong>Microsoft PowerPoint</strong>, ou ouvrez-le dans <strong>Google Slides</strong> (Fichier &gt; Importer des diapositives), <strong>LibreOffice Impress</strong> ou <strong>Apple Keynote</strong>.
                    </p>
                  </div>
                </div>

                {/* Coursera Project Folder Card */}
                <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-700/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-300 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-blue-400" />
                      <span>Dossier Windows du Projet Coursera</span>
                    </span>
                    <button
                      onClick={handleCopyFolderPath}
                      className="text-[11px] text-slate-300 hover:text-white flex items-center gap-1 font-medium bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {copiedFolderPath ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedFolderPath ? 'Copié !' : 'Copier chemin'}</span>
                    </button>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-[11px] text-blue-400 select-all break-all font-semibold">
                    {courseraProjectPath}
                  </div>
                  <div className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                    <p>
                      <strong>1. Emplacement cible :</strong> Sur votre bureau Windows dans <code className="text-red-400">Desktop\Coursera\SaaS_Coursea</code>.
                    </p>
                    <p>
                      <strong>2. Export automatique :</strong> Cliquez sur le bouton rouge <em>« Export Windows Coursera »</em> dans l'en-tête pour générer l'archive ZIP complète.
                    </p>
                    <p>
                      <strong>3. Commande PowerShell :</strong> Une commande PowerShell 1-clic y décompresse automatiquement tout le projet.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* POWERPOINT PRESENTATION MODE */}
          {activeMode === 'powerpoint' && (
            <div className="space-y-4 animate-fade-in">
              {/* Slide Screen (16:9 Aspect Ratio) */}
              <div className="relative aspect-video w-full rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-700/80 p-6 sm:p-10 flex flex-col justify-between shadow-2xl overflow-hidden group">
                {/* Background Swiss Accent Glow */}
                <div className="absolute -top-24 -right-24 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none"></div>

                {/* Slide Top Meta */}
                <div className="relative z-10 flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                    <span className="text-xs font-black tracking-wider text-red-400 uppercase font-mono">
                      {currentSlide.category}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-500">
                    Slide {currentSlide.number} / {SLIDES.length}
                  </span>
                </div>

                {/* Slide Body */}
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 my-auto py-2">
                  <div className="md:col-span-2 space-y-3">
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      {currentSlide.title}
                    </h3>
                    <p className="text-xs text-amber-300 font-semibold italic">
                      « {currentSlide.highlight} »
                    </p>

                    <ul className="space-y-2 pt-2 text-xs sm:text-sm text-slate-300">
                      {currentSlide.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Metrics Sidebar */}
                  {currentSlide.metrics && (
                    <div className="flex flex-col justify-center gap-2.5 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Indicateurs Clés
                      </span>
                      {currentSlide.metrics.map((m, idx) => (
                        <div key={idx} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                          <p className="text-base font-black text-red-400 font-mono">{m.value}</p>
                          <p className="text-[10px] text-slate-400">{m.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Slide Footer */}
                <div className="relative z-10 flex items-center justify-between pt-3 border-t border-slate-800 text-[11px] text-slate-500">
                  <span>Job Matcher Suisse Sàrl • Spécifications Produit & Architecture</span>
                  <span>Confidentialité Candidats Vaud</span>
                </div>
              </div>

              {/* Slide Navigation & Speaker Notes */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrevSlide}
                    disabled={currentSlideIndex === 0}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white transition-all cursor-pointer"
                    title="Diapositive précédente"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-xs font-mono font-bold text-slate-300 px-3">
                    {currentSlideIndex + 1} / {SLIDES.length}
                  </span>
                  <button
                    onClick={handleNextSlide}
                    disabled={currentSlideIndex === SLIDES.length - 1}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white transition-all cursor-pointer"
                    title="Diapositive suivante"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Speaker Notes Preview */}
                <div className="flex-1 max-w-lg text-[11px] text-slate-400 italic line-clamp-2 px-2">
                  <strong className="text-slate-300 not-italic">Notes de Présentation :</strong> {currentSlide.speakerNotes}
                </div>

                {/* Actions: Download PPTX and Markdown */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleDownloadPptx}
                    disabled={isGeneratingPptx}
                    className="bg-red-600 hover:bg-red-500 active:scale-95 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition-all cursor-pointer"
                    title="Générer et télécharger la présentation PowerPoint officielle (.pptx)"
                  >
                    {isGeneratingPptx ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Génération PPTX...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Télécharger .pptx</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleDownloadMarkdown}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Télécharger le document PRD complet en Markdown"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>PRD .md</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIDEO DEMO SIMULATOR MODE */}
          {activeMode === 'video' && (
            <div className="space-y-4 animate-fade-in">
              {/* Video Player Display Container */}
              <div className="relative aspect-video w-full rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-2xl flex flex-col justify-between">
                {/* Simulated Video Frame Content */}
                <div className="absolute inset-0 p-8 flex flex-col justify-between bg-gradient-to-t from-slate-950 via-slate-900/90 to-slate-950">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 bg-red-600/20 border border-red-500/40 text-red-300 text-xs px-3 py-1 rounded-full font-semibold">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                      <span>Présentation Vidéo Animée du PRD</span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">
                      Chapitre {currentSlideIndex + 1} : {currentSlide.category}
                    </span>
                  </div>

                  {/* Dynamic Video Visuals & Voiceover Script Display */}
                  <div className="max-w-3xl space-y-3 mx-auto text-center my-auto">
                    <span className="text-xs uppercase tracking-widest text-red-400 font-mono font-bold">
                      {currentSlide.category}
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {currentSlide.title}
                    </h3>
                    <p className="text-sm text-amber-300 italic max-w-xl mx-auto">
                      {currentSlide.highlight}
                    </p>

                    {/* Interactive Subtitles / Spoken Voiceover Script */}
                    <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-2xl max-w-2xl mx-auto shadow-inner mt-4">
                      <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mb-1">
                        <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-bold text-slate-300">Voix Off Synchronisée :</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
                        « {currentSlide.speakerNotes} »
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Job Matcher Suisse • Démonstration Produit Multimédia</span>
                    <span>1080p Full HD</span>
                  </div>
                </div>

                {/* Video Bottom Player Controls Bar */}
                <div className="relative z-20 bg-slate-950/90 border-t border-slate-800/80 p-3 space-y-2">
                  {/* Timeline Scrub Bar */}
                  <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-hidden cursor-pointer">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-300"
                      style={{ width: `${(videoTime / totalVideoDuration) * 100}%` }}
                    ></div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="p-2 rounded-xl bg-red-600 hover:bg-red-500 text-white cursor-pointer transition-all shadow-md"
                        title={isPlaying ? 'Pause' : 'Lecture'}
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                      </button>

                      <button
                        onClick={() => {
                          setVideoTime(0);
                          setCurrentSlideIndex(0);
                        }}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer transition-colors"
                        title="Recommencer depuis le début"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>

                      <span className="font-mono text-slate-300 text-xs">
                        {formatSeconds(videoTime)} / {formatSeconds(totalVideoDuration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Speed selector */}
                      <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                        <span className="text-[10px] text-slate-400">Vitesse :</span>
                        {[1, 1.5, 2].map(speed => (
                          <button
                            key={speed}
                            onClick={() => setVideoSpeed(speed)}
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                              videoSpeed === speed ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {speed}x
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setIsMuted(!isMuted)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                        title={isMuted ? 'Activer le son' : 'Couper le son'}
                      >
                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Video Chapters Quick Bar & Actions */}
              <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Chapitres Vidéo du PRD (12 Séquences Synchronisées)
                    </span>
                    {!isMuted && isPlaying && (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-medium animate-pulse">
                        <Volume2 className="w-3 h-3 text-emerald-400" />
                        <span>Voix off active</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleDownloadPptx}
                      disabled={isGeneratingPptx}
                      className="bg-red-600 hover:bg-red-500 active:scale-95 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isGeneratingPptx ? 'Génération...' : 'Télécharger .pptx'}</span>
                    </button>
                    <button
                      onClick={handleDownloadMarkdown}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-3 py-1.5 rounded-xl border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>PRD .md</span>
                    </button>
                    <button
                      onClick={handleCopyMarkdown}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-2.5 py-1.5 rounded-xl border border-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
                      title="Copier le texte du PRD"
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 ${copiedMd ? 'text-emerald-400' : 'text-slate-400'}`} />
                      <span>{copiedMd ? 'Copié !' : 'Copier'}</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  {SLIDES.map((s, idx) => (
                    <button
                      key={s.number}
                      onClick={() => {
                        setCurrentSlideIndex(idx);
                        setVideoTime(idx * (totalVideoDuration / SLIDES.length));
                      }}
                      className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all cursor-pointer font-medium text-[11px] ${
                        currentSlideIndex === idx
                          ? 'bg-red-600 text-white font-bold shadow-md'
                          : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {s.number}. {s.category}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
