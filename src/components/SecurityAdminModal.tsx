import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  X,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Activity
} from 'lucide-react';
import { UserAccount } from '../types/auth';
import { secureFetch } from '../utils/apiClient';

interface SecurityEvent {
  id: string;
  timestamp: string;
  eventType: string;
  severity: 'info' | 'warn' | 'high' | 'critical';
  ip: string;
  path: string;
  method: string;
  userId?: string;
  details: string;
}

interface EnvItem {
  name: string;
  configured: boolean;
  required: boolean;
  scope: string;
}

interface SecurityAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount;
  adminBootstrap: { hasEnvPasscode: boolean; isClaimed: boolean; adminEmail: string } | null;
  onUserUpdated: (user: UserAccount) => void;
}

export const SecurityAdminModal: React.FC<SecurityAdminModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  adminBootstrap,
  onUserUpdated
}) => {
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [envItems, setEnvItems] = useState<EnvItem[]>([]);
  const [envWarnings, setEnvWarnings] = useState<string[]>([]);
  const [nodeEnv, setNodeEnv] = useState<string>('development');

  const isAdmin = currentUser.role === 'admin';
  const canBootstrap = Boolean(adminBootstrap && !adminBootstrap.hasEnvPasscode && !adminBootstrap.isClaimed);

  const loadSecurityLogs = async () => {
    setIsLoadingLogs(true);
    setAuthError(null);
    try {
      const res = await secureFetch('/api/admin/security-logs?limit=50');
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Accès administrateur refusé.');
        return;
      }
      setEvents(data.events || []);
      setEnvItems(data.environment?.items || []);
      setEnvWarnings(data.environment?.warnings || []);
      setNodeEnv(data.environment?.nodeEnv || 'development');
    } catch {
      setAuthError('Impossible de charger le journal de sécurité.');
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (isOpen && isAdmin) {
      loadSecurityLogs();
    }
  }, [isOpen, isAdmin]);

  if (!isOpen) return null;

  const handleUnlockOrClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmitting(true);
    try {
      const endpoint = canBootstrap ? '/api/admin/bootstrap' : '/api/admin/authenticate';
      const res = await secureFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Échec de vérification administrateur.');
        return;
      }
      if (data.user) {
        onUserUpdated(data.user);
      }
      setPasscode('');
    } catch {
      setAuthError('Erreur réseau lors de la vérification administrateur.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden text-slate-100 my-8">
        <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-red-950/50 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Centre d’Administration & Sécurité</h2>
              <p className="text-xs text-slate-400">
                Routes verrouillées • Journal des activités suspectes • Audit d’environnement
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
          {!isAdmin ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-200 flex items-start gap-3">
                <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Accès administrateur requis</p>
                  <p className="text-amber-200/80">
                    {canBootstrap
                      ? 'Premier démarrage : définissez un code administrateur robuste (min. 10 caractères, majuscule, minuscule, chiffre et symbole) pour revendiquer l’administration de cette instance.'
                      : 'Saisissez votre code administrateur (ou connectez-vous via Google avec le compte administrateur autorisé) pour accéder aux journaux et à l’export source.'}
                  </p>
                </div>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-red-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleUnlockOrClaim} className="space-y-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    {canBootstrap ? 'Nouveau code administrateur (revendication initiale)' : 'Code administrateur'}
                  </label>
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={e => setPasscode(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{canBootstrap ? 'Définir le code & Activer Admin' : 'Déverrouiller l’accès Admin'}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Session administrateur vérifiée ({currentUser.email}) • Mode : {nodeEnv}</span>
                </div>
                <button
                  onClick={loadSecurityLogs}
                  disabled={isLoadingLogs}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLogs ? 'animate-spin' : ''}`} />
                  <span>Actualiser</span>
                </button>
              </div>

              {/* Environment Variable Audit (booleans only, zero secrets) */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="font-bold text-slate-200 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-blue-400" />
                  <span>Vérification des variables d’environnement (côté serveur uniquement)</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {envItems.map(item => (
                    <div
                      key={item.name}
                      className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between"
                    >
                      <span className="font-mono text-[11px] text-slate-300 truncate">{item.name}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          item.configured
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.configured ? 'OK' : 'NON DÉFINI'}
                      </span>
                    </div>
                  ))}
                </div>
                {envWarnings.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {envWarnings.map((w, idx) => (
                      <p key={idx} className="text-[11px] text-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{w}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Suspicious Activity & Security Event Log */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="font-bold text-slate-200 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-red-400" />
                  <span>Journal des événements & activités suspectes ({events.length})</span>
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {events.length === 0 ? (
                    <p className="text-slate-500 italic">Aucun événement enregistré pour le moment.</p>
                  ) : (
                    events.map(ev => (
                      <div
                        key={ev.id}
                        className={`p-2.5 rounded-lg border text-[11px] flex flex-col gap-1 ${
                          ev.severity === 'critical' || ev.severity === 'high'
                            ? 'bg-red-950/30 border-red-800/60 text-red-100'
                            : ev.severity === 'warn'
                            ? 'bg-amber-950/30 border-amber-800/60 text-amber-100'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold">{ev.eventType}</span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(ev.timestamp).toLocaleTimeString('fr-CH')} • {ev.method} {ev.path}
                          </span>
                        </div>
                        <p className="text-slate-300">{ev.details}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
