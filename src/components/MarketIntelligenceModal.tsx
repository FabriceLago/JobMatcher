import React, { useState } from 'react';
import {
  Globe,
  MapPin,
  Search,
  ExternalLink,
  RefreshCw,
  X,
  Sparkles,
  Building2,
  Navigation,
  Compass,
  TrendingUp,
  Map
} from 'lucide-react';
import { secureFetch } from '../utils/apiClient';
import { sanitizeUrl } from '../utils/security';

interface MarketIntelligenceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MarketIntelligenceModal: React.FC<MarketIntelligenceModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'search' | 'maps'>('search');

  // Search Grounding State
  const [searchQuery, setSearchQuery] = useState(
    'Salaires moyens et tendances de recrutement des chefs de projet IT dans le canton de Vaud en 2026'
  );
  const [searchResult, setSearchResult] = useState<string | null>(null);
  const [webSources, setWebSources] = useState<Array<{ uri: string; title: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Maps Grounding State
  const [mapsQuery, setMapsQuery] = useState(
    'Entreprises technologiques et sièges sociaux situés à moins de 25 km de la gare de Lausanne'
  );
  const [mapsResult, setMapsResult] = useState<string | null>(null);
  const [mapSources, setMapSources] = useState<Array<{ uri: string; title: string }>>([]);
  const [isLocating, setIsLocating] = useState(false);

  const handleSearchGrounding = async () => {
    if (!searchQuery.trim() || isSearching) return;
    setIsSearching(true);
    setSearchResult(null);
    setWebSources([]);

    try {
      const res = await secureFetch('/api/search-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery })
      });

      if (!res.ok) throw new Error(`Erreur (${res.status})`);
      const data = await res.json();
      setSearchResult(data.text);
      setWebSources(data.webSources || []);
    } catch (err: any) {
      console.error('Search grounding error:', err);
      setSearchResult(`Erreur lors de la recherche : ${err.message}`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleMapsGrounding = async () => {
    if (!mapsQuery.trim() || isLocating) return;
    setIsLocating(true);
    setMapsResult(null);
    setMapSources([]);

    try {
      // Default coordinates: Lausanne Gare (46.5197, 6.6323)
      let lat = 46.5197;
      let lng = 6.6323;

      if (navigator.geolocation) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 });
          });
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        } catch {
          // keep default Lausanne coordinates
        }
      }

      const res = await secureFetch('/api/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: mapsQuery,
          latitude: lat,
          longitude: lng
        })
      });

      if (!res.ok) throw new Error(`Erreur (${res.status})`);
      const data = await res.json();
      setMapsResult(data.text);
      setMapSources(data.mapSources || []);
    } catch (err: any) {
      console.error('Maps grounding error:', err);
      setMapsResult(`Erreur lors de la localisation : ${err.message}`);
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-4xl w-full max-h-[92vh] shadow-2xl flex flex-col overflow-hidden text-white my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-red-950 via-slate-900 to-slate-900 border-b border-red-800/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-red-600 flex items-center justify-center text-white shadow-md">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white">Veille Marché & Cartographie Vaud</h3>
                <span className="text-[10px] bg-red-600/30 text-red-300 border border-red-500/40 px-2 py-0.2 rounded-full font-semibold">
                  Google Search & Maps Grounding
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Informations en direct et géolocalisation des employeurs directs (Canton de Vaud, 20-30 km)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center gap-1 text-xs">
              <button
                onClick={() => setActiveTab('search')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'search' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Google Search</span>
              </button>
              <button
                onClick={() => setActiveTab('maps')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'maps' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Google Maps Vaud</span>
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
          {activeTab === 'search' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Recherche d'Intelligence Marché en Temps Réel (Google Search Grounding)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Ex: Évolution du salaire brut médian d'ingénieur EPFL à Lausanne..."
                    className="flex-1 bg-slate-950 border border-slate-700/80 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={handleSearchGrounding}
                    disabled={isSearching || !searchQuery.trim()}
                    className="bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-40 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md flex items-center gap-2 transition-all cursor-pointer shrink-0"
                  >
                    {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    <span>Rechercher</span>
                  </button>
                </div>
              </div>

              {/* Quick Suggestion Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                <button
                  onClick={() => {
                    setSearchQuery("Recrutements actuels et postes ouverts chez Logitech, Vaudoise et BCV");
                  }}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  🏢 Postes Logitech & BCV
                </button>
                <button
                  onClick={() => {
                    setSearchQuery("Grille salariale moyenne des cadres en Suisse romande 2026");
                  }}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  💰 Salaires Cadres Vaud
                </button>
                <button
                  onClick={() => {
                    setSearchQuery("Règles d'indemnisation chômage et preuves acceptées par l'ORP Vaud");
                  }}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  ⚖️ Preuves Valables ORP
                </button>
              </div>

              {/* Result Area */}
              {searchResult && (
                <div className="space-y-4 pt-2">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap shadow-inner">
                    {searchResult}
                  </div>

                  {webSources.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                        Sources Web Certifiées & Citations Google Search :
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {webSources.map((source, idx) => (
                          <a
                            key={idx}
                            href={sanitizeUrl(source.uri)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 text-xs text-blue-400 transition-colors group"
                          >
                            <span className="truncate pr-2 font-medium text-slate-200 group-hover:text-white">
                              {source.title}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-blue-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'maps' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Recherche & Géolocalisation d'Employeurs Directs (Google Maps Grounding)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mapsQuery}
                    onChange={e => setMapsQuery(e.target.value)}
                    placeholder="Ex: Parcs d'innovation, sièges d'assurances et MedTech à Lausanne/Morges..."
                    className="flex-1 bg-slate-950 border border-slate-700/80 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={handleMapsGrounding}
                    disabled={isLocating || !mapsQuery.trim()}
                    className="bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-40 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md flex items-center gap-2 transition-all cursor-pointer shrink-0"
                  >
                    {isLocating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                    <span>Localiser</span>
                  </button>
                </div>
              </div>

              {/* Quick Location Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                <button
                  onClick={() => setMapsQuery("EPFL Innovation Park et entreprises directes à Ecublens")}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  🎓 EPFL Innovation Park
                </button>
                <button
                  onClick={() => setMapsQuery("Biopôle Lausanne à Épalinges et entreprises pharma / medtech")}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  🧬 Biopôle Lausanne (Épalinges)
                </button>
                <button
                  onClick={() => setMapsQuery("Y-Parc Yverdon-les-Bains et Pôle industriel Vaud")}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  🏭 Y-Parc Yverdon
                </button>
                <button
                  onClick={() => setMapsQuery("Sièges d'assurances et banques à Lausanne centre (BCV, Vaudoise)")}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800 cursor-pointer whitespace-nowrap"
                >
                  🏦 Sièges BCV & Vaudoise
                </button>
              </div>

              {/* Result Area */}
              {mapsResult && (
                <div className="space-y-4 pt-2">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap shadow-inner">
                    {mapsResult}
                  </div>

                  {mapSources.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                        Lieux Cartographiés & Liens Google Maps Officiels :
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {mapSources.map((source, idx) => (
                          <a
                            key={idx}
                            href={sanitizeUrl(source.uri)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 text-xs text-emerald-400 transition-colors group"
                          >
                            <span className="truncate pr-2 font-medium text-slate-200 group-hover:text-white">
                              {source.title}
                            </span>
                            <Map className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
