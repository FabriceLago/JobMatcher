import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Send,
  ShieldAlert,
  Search,
  Filter,
  Sparkles,
  RefreshCw,
  PlusCircle,
  X,
  ArrowUpDown,
  Upload,
  FileText,
  Play,
  Radar,
  Presentation,
  Bot,
  Film,
  Globe,
  Dna
} from 'lucide-react';
import { JobOffer, JobStatus, UserProfile } from '../types';
import { UserAccount } from '../types/auth';
import { JobCard } from './JobCard';
import { AIKeywordSuggester } from './AIKeywordSuggester';

interface DashboardViewProps {
  jobs: JobOffer[];
  userProfile: UserProfile;
  currentUser?: UserAccount;
  onOpenNewOffer: () => void;
  onNavigateRadar?: () => void;
  onOpenUploadCV?: () => void;
  onOpenVideoGuide?: () => void;
  onOpenWelcome?: () => void;
  onOpenTrialModal?: () => void;
  onOpenPrdPresentation?: () => void;
  onOpenChatbot?: () => void;
  onOpenMediaStudio?: () => void;
  onOpenMarketIntel?: () => void;
  onOpenBioScience?: () => void;
  onOpenDossier: (job: JobOffer) => void;
  onOpenOptionB: (job: JobOffer) => void;
  onUpdateStatus: (jobId: string, newStatus: JobStatus) => void;
  onDeleteJob: (jobId: string) => void;
  onResetDemoData: () => void;
  onAddSkillToProfile?: (skillName: string, category: string, reason?: string) => void;
  onCopyNotice?: (text: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  jobs,
  userProfile,
  currentUser,
  onOpenNewOffer,
  onNavigateRadar,
  onOpenUploadCV,
  onOpenVideoGuide,
  onOpenWelcome,
  onOpenTrialModal,
  onOpenPrdPresentation,
  onOpenChatbot,
  onOpenMediaStudio,
  onOpenMarketIntel,
  onOpenBioScience,
  onOpenDossier,
  onOpenOptionB,
  onUpdateStatus,
  onDeleteJob,
  onResetDemoData,
  onAddSkillToProfile,
  onCopyNotice
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'ready' | 'optionB' | 'applied' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'date' | 'company'>('match');

  // Counters
  const countReady = jobs.filter(j => j.status === 'ready_to_send').length;
  const countOptionB = jobs.filter(j => j.status === 'waiting_info').length;
  const countApplied = jobs.filter(j => j.status === 'applied').length;
  const countRejected = jobs.filter(j => j.status === 'rejected' || j.isEliminated).length;

  // Filtered jobs
  const filteredJobs = jobs
    .filter(job => {
      // Status filter
      if (selectedFilter === 'ready' && job.status !== 'ready_to_send') return false;
      if (selectedFilter === 'optionB' && job.status !== 'waiting_info') return false;
      if (selectedFilter === 'applied' && job.status !== 'applied') return false;
      if (selectedFilter === 'rejected' && (!job.isEliminated && job.status !== 'rejected')) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = job.title.toLowerCase().includes(q);
        const matchCompany = job.company.toLowerCase().includes(q);
        const matchLocation = job.location.toLowerCase().includes(q);
        const matchWhy = job.theWhy?.toLowerCase().includes(q);
        return matchTitle || matchCompany || matchLocation || matchWhy;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'match') {
        return b.matchScore - a.matchScore;
      }
      if (sortBy === 'date') {
        const dateA = new Date(a.publicationDate || a.createdAt).getTime();
        const dateB = new Date(b.publicationDate || b.createdAt).getTime();
        return dateB - dateA;
      }
      if (sortBy === 'company') {
        return a.company.localeCompare(b.company);
      }
      return 0;
    });

  const handleResetFilters = () => {
    setSelectedFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Onboarding Callout if no CV uploaded yet */}
      {!userProfile.hasCvUploaded && (
        <div className="bg-gradient-to-r from-red-950 via-slate-900 to-red-950 rounded-2xl p-6 border border-red-600/60 shadow-xl text-white flex flex-col md:flex-row md:items-center justify-between gap-5 animate-slide-up">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 bg-red-500/20 border border-red-500/40 text-red-300 text-xs px-2.5 py-0.5 rounded-full font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-red-400" />
              <span>Étape 1 : Votre Profil Candidat</span>
            </div>
            <h3 className="text-lg md:text-xl font-bold tracking-tight">
              Importez votre CV en format PDF ou Word
            </h3>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Téléversez votre propre curriculum vitae. L'intelligence artificielle en extrait automatiquement toutes vos compétences, diplômes et expériences pour personnaliser le matching à 100% et rédiger vos dossiers de candidature.
            </p>
          </div>
          {onOpenUploadCV && (
            <button
              onClick={onOpenUploadCV}
              className="bg-red-600 hover:bg-red-500 active:scale-95 text-white font-semibold text-xs px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 transition-all cursor-pointer shrink-0 self-start md:self-auto hover:shadow-red-900/40 hover:shadow-xl"
            >
              <Upload className="w-4 h-4" />
              <span>Importer mon CV (PDF / Word)</span>
            </button>
          )}
        </div>
      )}

      {/* Top Banner: Presentation */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700/80 shadow-md text-white transition-all hover:shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 bg-red-600/30 border border-red-500/40 text-red-300 text-xs px-2.5 py-0.5 rounded-full font-semibold mb-1">
              <span className="animate-float inline-block">🇨🇭</span>
              <span>Job Matcher</span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight">
              Tableau de Bord & Pipeline de Candidatures
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Filtrage strict à 100% {userProfile.hasCvUploaded && userProfile.jobTitle ? <span>pour <strong className="text-white">{userProfile.jobTitle}</strong></span> : 'adapté à votre profil'}. Entreprises finales directes, rayon de 20-30km autour de Lausanne, dédoublonnage automatique et apprentissage continu.
            </p>
            {userProfile.hasCvUploaded && (
              <div className="pt-1 flex items-center gap-2 text-xs text-emerald-400">
                <FileText className="w-3.5 h-3.5" />
                <span>CV actif : <strong>{userProfile.cvFileName}</strong></span>
                {onOpenUploadCV && (
                  <button
                    onClick={onOpenUploadCV}
                    className="text-[11px] text-slate-300 hover:text-white underline ml-1 cursor-pointer"
                  >
                    Remplacer
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenWelcome && (
              <button
                onClick={onOpenWelcome}
                className="bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 text-xs px-3 py-2.5 rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Consulter le guide de bienvenue et explications"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Guide de Bienvenue</span>
              </button>
            )}
            {onOpenVideoGuide && (
              <button
                onClick={onOpenVideoGuide}
                className="bg-red-950/60 hover:bg-red-900/80 active:scale-95 text-red-200 border border-red-700/60 text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow flex items-center gap-1.5 transition-all cursor-pointer"
                title="Regarder la vidéo démo explicative du fonctionnement"
              >
                <Play className="w-3.5 h-3.5 fill-red-400 text-red-400" />
                <span>Vidéo Démo</span>
              </button>
            )}
            {onOpenPrdPresentation && (
              <button
                onClick={onOpenPrdPresentation}
                className="bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 active:scale-95 text-white font-semibold text-xs px-3.5 py-2.5 rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer shadow-red-950/30"
                title="Consulter le PRD Exécutif en Vidéo synchronisée et télécharger le PowerPoint officiel (.pptx)"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>PRD Vidéo & PowerPoint</span>
              </button>
            )}
            {onNavigateRadar && (
              <button
                onClick={onNavigateRadar}
                className="bg-red-600 hover:bg-red-500 active:scale-95 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer hover:shadow-red-900/30"
                title="Détecter automatiquement des offres d'entreprises directes en Romandie"
              >
                <Radar className="w-4 h-4 text-white" />
                <span>Radar d'Offres Directes</span>
              </button>
            )}
            <button
              onClick={onOpenNewOffer}
              className="bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Coller une offre</span>
            </button>
            <button
              onClick={onResetDemoData}
              className="bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 text-xs px-3 py-2.5 rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
              title="Recharger les exemples de référence (EPFL, Vaudoise, Nestlé, Swissquote...)"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Exemples</span>
            </button>
          </div>
        </div>
      </div>

      {/* Suite d'Outils IA Spécialisés Romandie */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {onOpenChatbot && (
          <div
            onClick={onOpenChatbot}
            className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-700/60 hover:border-indigo-500 transition-all cursor-pointer shadow-md group hover:shadow-indigo-950/40"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Bot className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-mono bg-indigo-900/60 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-700/60">
                Multi-Turn & Audio
              </span>
            </div>
            <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
              Coach Carrière IA
            </h4>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Argon, Flash 3.8 & transcription micro Gemini 3.5 pour simuler vos entretiens et posture Option C.
            </p>
          </div>
        )}

        {onOpenMediaStudio && (
          <div
            onClick={onOpenMediaStudio}
            className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/60 to-slate-900 border border-amber-700/60 hover:border-amber-500 transition-all cursor-pointer shadow-md group hover:shadow-amber-950/40"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-8 h-8 rounded-xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center text-amber-400 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <Film className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-mono bg-amber-900/60 text-amber-300 px-2 py-0.5 rounded-full border border-amber-700/60">
                Nano Banana & Veo 3
              </span>
            </div>
            <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
              Studio Média IA
            </h4>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Génération de portraits professionnels studio et animation vidéo de présentation avec Veo 3.1.
            </p>
          </div>
        )}

        {onOpenMarketIntel && (
          <div
            onClick={onOpenMarketIntel}
            className="p-4 rounded-2xl bg-gradient-to-br from-blue-950/60 to-slate-900 border border-blue-700/60 hover:border-blue-500 transition-all cursor-pointer shadow-md group hover:shadow-blue-950/40"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Globe className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-mono bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded-full border border-blue-700/60">
                Search & Maps
              </span>
            </div>
            <h4 className="text-sm font-bold text-white group-hover:text-blue-300 transition-colors">
              Veille & Carto Vaud
            </h4>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Recherche web en temps réel et géolocalisation des entreprises directes à 20-30 km de Lausanne.
            </p>
          </div>
        )}

        {onOpenBioScience && (
          <div
            onClick={onOpenBioScience}
            className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-700/60 hover:border-emerald-500 transition-all cursor-pointer shadow-md group hover:shadow-emerald-950/40"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Dna className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-mono bg-emerald-900/60 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-700/60">
                Science Skills
              </span>
            </div>
            <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
              BioScience Hub
            </h4>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Cibles AlphaFold DB, UniProt & littérature PubMed pour l'écosystème Biotech/MedTech vaudois.
            </p>
          </div>
        )}
      </div>

      {/* Swiss Subscription & 7-Day Free Trial Notice Bar */}
      {currentUser && (
        <div className="bg-gradient-to-r from-red-950/50 via-slate-900 to-amber-950/30 border border-red-700/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300 shadow-md transition-all hover:border-red-600/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center shrink-0">
              <span className="text-base">🇨🇭</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="font-bold text-white text-xs">
                  {currentUser.subscriptionPlan === 'pro_lausanne'
                    ? 'Abonnement Pro Actif (CHF 69.- / mois)'
                    : currentUser.subscriptionPlan === 'standard_lausanne'
                    ? 'Abonnement Standard Actif (CHF 39.- / mois)'
                    : 'Période d\'Essai Gratuit Active (7 jours offerts)'}
                </span>
                <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.2 rounded-full font-mono">
                  Déductible impôts Vaud
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Accès complet aux algorithmes de matching suisse, dossiers 3 volets certifiés, simulateur d'entretiens et justificatifs ORP.
              </p>
            </div>
          </div>
          {onOpenTrialModal && (
            <button
              onClick={onOpenTrialModal}
              className="bg-red-600/90 hover:bg-red-600 active:scale-95 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <span>{currentUser.subscriptionPlan === 'free_trial' ? 'Choisir un abonnement CHF' : 'Gérer mon abonnement'}</span>
              <span>→</span>
            </button>
          )}
        </div>
      )}

      {/* KPI Stats Cards - Clickable to filter */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div
          onClick={() => setSelectedFilter(selectedFilter === 'ready' ? 'all' : 'ready')}
          className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-98 group ${
            selectedFilter === 'ready'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/30 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">100% Matchs</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{countReady}</div>
          <p className="text-[11px] text-slate-500 mt-1">Prêts à l'envoi immédiat</p>
        </div>

        <div
          onClick={() => setSelectedFilter(selectedFilter === 'optionB' ? 'all' : 'optionB')}
          className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-98 group ${
            selectedFilter === 'optionB'
              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 ring-2 ring-amber-500/30 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-800'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">Option B</span>
            <Clock className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-amber-700 dark:text-amber-400">{countOptionB}</div>
          <p className="text-[11px] text-slate-500 mt-1">Arbitrage en attente (&gt;85%)</p>
        </div>

        <div
          onClick={() => setSelectedFilter(selectedFilter === 'applied' ? 'all' : 'applied')}
          className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-98 group ${
            selectedFilter === 'applied'
              ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-2 ring-blue-500/30 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-800'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Postulés</span>
            <Send className="w-4 h-4 text-blue-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-blue-700 dark:text-blue-400">{countApplied}</div>
          <p className="text-[11px] text-slate-500 mt-1">Dossiers transmis</p>
        </div>

        <div
          onClick={() => setSelectedFilter(selectedFilter === 'rejected' ? 'all' : 'rejected')}
          className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-98 group ${
            selectedFilter === 'rejected'
              ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 ring-2 ring-rose-500/30 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-800'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">Éliminés</span>
            <ShieldAlert className="w-4 h-4 text-rose-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-rose-700 dark:text-rose-400">{countRejected}</div>
          <p className="text-[11px] text-slate-500 mt-1">Cabinets, hors-zone, juridique</p>
        </div>
      </div>

      {/* AI Missing Keyword & Competency Gap Suggester */}
      <AIKeywordSuggester
        userProfile={userProfile}
        jobs={jobs}
        onAddSkillToProfile={onAddSkillToProfile || (() => {})}
        onCopyNotice={onCopyNotice}
      />

      {/* Filter Bar, Sort & Search */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 text-xs">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-bold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Toutes ({jobs.length})
          </button>
          <button
            onClick={() => setSelectedFilter('ready')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedFilter === 'ready'
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            100% Prêts ({countReady})
          </button>
          <button
            onClick={() => setSelectedFilter('optionB')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedFilter === 'optionB'
                ? 'bg-amber-600 text-white font-bold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Option B ({countOptionB})
          </button>
          <button
            onClick={() => setSelectedFilter('applied')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedFilter === 'applied'
                ? 'bg-blue-600 text-white font-bold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Postulés ({countApplied})
          </button>
          <button
            onClick={() => setSelectedFilter('rejected')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedFilter === 'rejected'
                ? 'bg-rose-700 text-white font-bold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Éliminés ({countRejected})
          </button>
        </div>

        {/* Right: Sort and Search */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          {/* Sort selector */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-red-500 cursor-pointer"
            >
              <option value="match">Trier par score</option>
              <option value="date">Plus récentes</option>
              <option value="company">Entreprise (A-Z)</option>
            </select>
          </div>

          {/* Search bar with clear button */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Rechercher titre, entreprise..."
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-9 pr-8 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Offers Grid */}
      {filteredJobs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mx-auto">
            <Filter className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            Aucune opportunité ne correspond à ces critères
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {searchQuery || selectedFilter !== 'all'
              ? 'Essayez de réinitialiser vos filtres ou d’ajuster votre recherche.'
              : 'Commencez par analyser une offre d’emploi pour enrichir votre tableau de bord.'}
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            {(searchQuery || selectedFilter !== 'all') && (
              <button
                onClick={handleResetFilters}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            )}
            <button
              onClick={onOpenNewOffer}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Analyser une annonce</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredJobs.map(job => (
            <JobCard
              key={job.id}
              job={job}
              onOpenDossier={onOpenDossier}
              onOpenOptionB={onOpenOptionB}
              onUpdateStatus={onUpdateStatus}
              onDeleteJob={onDeleteJob}
              onCopyNotice={onCopyNotice}
            />
          ))}
        </div>
      )}
    </div>
  );
};
