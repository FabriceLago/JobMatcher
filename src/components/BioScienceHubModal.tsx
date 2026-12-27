import React, { useState } from 'react';
import {
  Dna,
  BookOpen,
  Microscope,
  ExternalLink,
  Search,
  RefreshCw,
  X,
  FileCheck2,
  Atom,
  CheckCircle2,
  Building,
  Award
} from 'lucide-react';
import { secureFetch } from '../utils/apiClient';
import { sanitizeUrl } from '../utils/security';

interface BioScienceHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInjectSkill?: (skillName: string) => void;
}

export const BioScienceHubModal: React.FC<BioScienceHubModalProps> = ({ isOpen, onClose, onInjectSkill }) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'targets' | 'literature'>('targets');

  // Protein targets state (UniProt + AlphaFold DB)
  const [targetQuery, setTargetQuery] = useState('EGFR');
  const [targetsData, setTargetsData] = useState<any | null>(null);
  const [isLoadingTargets, setIsLoadingTargets] = useState(false);

  // Literature search state (PubMed E-Utilities + Europe PMC)
  const [literatureQuery, setLiteratureQuery] = useState('monoclonal antibody oncology clinical trial');
  const [literatureData, setLiteratureData] = useState<any | null>(null);
  const [isLoadingLit, setIsLoadingLit] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Fetch UniProt & AlphaFold DB prediction
  const handleFetchTargets = async () => {
    if (!targetQuery.trim() || isLoadingTargets) return;
    setIsLoadingTargets(true);
    setTargetsData(null);
    setStatusMessage(null);

    try {
      const res = await secureFetch(`/api/science/targets?q=${encodeURIComponent(targetQuery)}`);
      if (!res.ok) throw new Error(`Erreur (${res.status})`);
      const data = await res.json();
      setTargetsData(data);
    } catch (err: any) {
      console.error('Science target error:', err);
      setStatusMessage(`Erreur lors de la récupération des données scientifiques : ${err.message}`);
    } finally {
      setIsLoadingTargets(false);
    }
  };

  // Fetch PubMed articles
  const handleFetchLiterature = async () => {
    if (!literatureQuery.trim() || isLoadingLit) return;
    setIsLoadingLit(true);
    setLiteratureData(null);
    setStatusMessage(null);

    try {
      const res = await secureFetch(`/api/science/literature?term=${encodeURIComponent(literatureQuery)}`);
      if (!res.ok) throw new Error(`Erreur (${res.status})`);
      const data = await res.json();
      setLiteratureData(data);
    } catch (err: any) {
      console.error('Science literature error:', err);
      setStatusMessage(`Erreur PubMed : ${err.message}`);
    } finally {
      setIsLoadingLit(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-4xl w-full max-h-[92vh] shadow-2xl flex flex-col overflow-hidden text-white my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-emerald-800/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-md">
              <Dna className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white">Hub Carrières BioScience & Health Valley</h3>
                <span className="text-[10px] bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 px-2 py-0.2 rounded-full font-semibold">
                  Science Skills (UniProt, AlphaFold DB & PubMed)
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Écosystème Biotech, Pharma & MedTech en Romandie (Biopôle Lausanne, CHUV, EPFL)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center gap-1 text-xs">
              <button
                onClick={() => setActiveTab('targets')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'targets' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Atom className="w-3.5 h-3.5" />
                <span>Cibles & AlphaFold</span>
              </button>
              <button
                onClick={() => setActiveTab('literature')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'literature' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Littérature PubMed</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Container */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {statusMessage && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-xs text-emerald-200 flex items-center justify-between gap-2">
              <span>{statusMessage}</span>
              <button type="button" onClick={() => setStatusMessage(null)} className="text-emerald-400 hover:text-white cursor-pointer">✕</button>
            </div>
          )}
          {activeTab === 'targets' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Recherche de Cibles Thérapeutiques & Modèles 3D AlphaFold DB
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={targetQuery}
                    onChange={e => setTargetQuery(e.target.value)}
                    placeholder="Ex: TP53, EGFR, ABL1, CASP3, PDCD1..."
                    className="flex-1 bg-slate-950 border border-slate-700/80 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleFetchTargets}
                    disabled={isLoadingTargets || !targetQuery.trim()}
                    className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-40 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md flex items-center gap-2 transition-all cursor-pointer shrink-0"
                  >
                    {isLoadingTargets ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Microscope className="w-4 h-4" />}
                    <span>Analyser</span>
                  </button>
                </div>
              </div>

              {/* Quick Target Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                {['EGFR', 'TP53', 'INS', 'CASP3', 'VEGFA', 'TNF', 'PDCD1'].map(t => (
                  <button
                    key={t}
                    onClick={() => {
                      setTargetQuery(t);
                    }}
                    className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap font-mono"
                  >
                    🧬 {t}
                  </button>
                ))}
              </div>

              {targetsData && (
                <div className="space-y-4 pt-2">
                  {/* AlphaFold DB Card */}
                  {targetsData.alphaFold && (
                    <div className="bg-gradient-to-br from-emerald-950/60 via-slate-950 to-slate-950 border border-emerald-600/40 rounded-2xl p-5 space-y-3 shadow-md">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Atom className="w-5 h-5 text-emerald-400" />
                          <h4 className="text-sm font-bold text-white">
                            Structure Prédite AlphaFold DB : {targetsData.alphaFold.entryId}
                          </h4>
                        </div>
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-mono">
                          Modèle v6 Validé
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        {targetsData.alphaFold.uniprotDescription || 'Structure macromoléculaire haute fidélité disponible pour analyses structurales et docking moléculaire.'}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        {targetsData.alphaFold.pdbUrl && (
                          <a
                            href={sanitizeUrl(targetsData.alphaFold.pdbUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-700/60 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-medium transition-colors"
                          >
                            <span>Télécharger PDB</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}

                        {targetsData.alphaFold.cifUrl && (
                          <a
                            href={sanitizeUrl(targetsData.alphaFold.cifUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-medium transition-colors"
                          >
                            <span>Format mmCIF</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}

                        {onInjectSkill && (
                          <button
                            onClick={() => {
                              onInjectSkill(`Expertise Cible Thérapeutique : ${targetQuery.toUpperCase()}`);
                              setStatusMessage(`Compétence scientifique « ${targetQuery.toUpperCase()} » ajoutée à votre profil !`);
                            }}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-colors cursor-pointer ml-auto"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Ajouter au CV Maître</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* UniProt Results List */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Entrées UniProtKB Rapprochées (Biopôle Lausanne & Suisse) :
                    </span>
                    <div className="grid grid-cols-1 gap-2.5">
                      {(targetsData.results || []).map((entry: any, i: number) => (
                        <div
                          key={i}
                          className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60">
                                {entry.accession}
                              </span>
                              <span className="font-semibold text-white">{entry.gene}</span>
                              <span className="text-slate-500">•</span>
                              <span className="text-slate-400 italic">{entry.organism}</span>
                            </div>
                            <p className="text-slate-300 text-xs">{entry.proteinName}</p>
                            <p className="text-[11px] text-slate-500">Longueur : {entry.sequenceLength} résidus (acides aminés)</p>
                          </div>

                          <a
                            href={sanitizeUrl(`https://www.uniprot.org/uniprotkb/${encodeURIComponent(String(entry.accession || ''))}/entry`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 px-3 py-1.5 rounded-xl flex items-center justify-center gap-1.5 font-medium transition-colors shrink-0"
                          >
                            <span>Fiche UniProt</span>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'literature' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Recherche d'Articles & Essais Cliniques (NCBI PubMed E-Utilities)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={literatureQuery}
                    onChange={e => setLiteratureQuery(e.target.value)}
                    placeholder="Ex: CAR-T cell immunotherapy, microfluidics lab-on-a-chip..."
                    className="flex-1 bg-slate-950 border border-slate-700/80 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleFetchLiterature}
                    disabled={isLoadingLit || !literatureQuery.trim()}
                    className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-40 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md flex items-center gap-2 transition-all cursor-pointer shrink-0"
                  >
                    {isLoadingLit ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    <span>Interroger PubMed</span>
                  </button>
                </div>
              </div>

              {/* Quick Literature Queries */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                <button
                  onClick={() => setLiteratureQuery("CRISPR gene editing therapeutics")}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  🧬 CRISPR Therapeutics
                </button>
                <button
                  onClick={() => setLiteratureQuery("clinical trials oncology Lausanne CHUV")}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  🏥 Essais Cliniques CHUV
                </button>
                <button
                  onClick={() => setLiteratureQuery("computational drug discovery machine learning")}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  💻 AI Drug Discovery
                </button>
              </div>

              {literatureData && (
                <div className="space-y-3 pt-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    {literatureData.count} Publications Indexées via NCBI Entrez :
                  </span>

                  <div className="space-y-2.5">
                    {(literatureData.articles || []).map((art: any, i: number) => (
                      <div
                        key={i}
                        className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs hover:border-slate-700 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="font-bold text-white text-xs sm:text-sm leading-snug">
                            {art.title}
                          </h4>
                          <span className="font-mono text-[10px] bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 px-2 py-0.5 rounded shrink-0">
                            PMID {art.pmid}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          <span className="text-emerald-300 font-medium">{art.source}</span>
                          <span>•</span>
                          <span>{art.pubdate}</span>
                          {art.authors && (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-xs">{art.authors}</span>
                            </>
                          )}
                        </div>

                        <div className="pt-1 flex items-center justify-between">
                          <span className="text-[10px] text-slate-500 font-mono">
                            {art.doi ? `DOI: ${art.doi}` : ''}
                          </span>

                          <a
                            href={sanitizeUrl(art.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 px-3 py-1 rounded-xl flex items-center gap-1 font-semibold text-[11px] transition-colors"
                          >
                            <span>Lire sur PubMed</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
