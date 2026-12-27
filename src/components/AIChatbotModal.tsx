import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Bot,
  User,
  Send,
  Mic,
  MicOff,
  Sparkles,
  RefreshCw,
  X,
  Copy,
  Check,
  ChevronDown,
  ShieldCheck,
  Zap,
  Cpu,
  Award
} from 'lucide-react';
import { secureFetch } from '../utils/apiClient';

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  modelUsed?: string;
}

interface AIChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
  userContext?: {
    fullName?: string;
    jobTitle?: string;
    city?: string;
  };
}

export const AIChatbotModal: React.FC<AIChatbotModalProps> = ({ isOpen, onClose, userContext }) => {
  if (!isOpen) return null;

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return [
      {
        id: 'welcome-1',
        role: 'model',
        text: `Bonjour ${userContext?.fullName ? userContext.fullName : ''} ! 🇨🇭 Je suis votre assistant de carrière spécialisé pour la Suisse romande (Canton de Vaud et bassin lémanique).\n\nComment puis-je vous aider aujourd'hui ? Je peux vous coacher pour un entretien, simuler les questions d'un employeur direct, analyser la conformité de vos démarches ORP / LACI ou affiner votre posture salariale (Option C).`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'gemini-3.8-flash'
      }
    ];
  });

  const [inputText, setInputText] = useState('');
  const [selectedRole, setSelectedRole] = useState<'strategist' | 'tech_recruiter' | 'hr_director'>('strategist');
  const [selectedModel, setSelectedModel] = useState<'gemini-4-argon' | 'gemini-3.8-flash' | 'gemini-3.1-flash-lite'>('gemini-3.8-flash');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Audio Recording & Gemini-3.5-transcribe state
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText || inputText).trim();
    if (!textToSend || isLoading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await secureFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedHistory.map(m => ({ role: m.role, text: m.text })),
          role: selectedRole,
          model: selectedModel
        })
      });

      if (!response.ok) {
        throw new Error(`Erreur serveur (${response.status})`);
      }

      const data = await response.json();
      const modelMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        text: data.reply || "Je n'ai pas pu générer de réponse.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: data.model || selectedModel
      };
      setMessages(prev => [...prev, modelMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        text: `Désolé, une erreur s'est produite lors de la communication avec le modèle IA (${err.message}). Veuillez réessayer.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: selectedModel
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Start Audio Recording with browser MediaRecorder
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

      recorder.ondataavailable = e => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        // Stop audio tracks
        stream.getTracks().forEach(track => track.stop());
        await transcribeAudioBlob(audioBlob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Microphone access denied:', err);
      setMessages(prev => [
        ...prev,
        {
          id: `mic-err-${Date.now()}`,
          role: 'model',
          text: "Impossible d'accéder au microphone. Veuillez autoriser l'accès audio dans votre navigateur.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Transcribe audio using backend gemini-3.5-transcribe endpoint
  const transcribeAudioBlob = async (blob: Blob) => {
    if (blob.size > MAX_AUDIO_BYTES) {
      setMessages(prev => [
        ...prev,
        {
          id: `aud-err-${Date.now()}`,
          role: 'model',
          text: 'Enregistrement audio trop volumineux (limite de sécurité : 10 Mo maximum).',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      return;
    }
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        try {
          const base64Data = reader.result as string;
          const res = await secureFetch('/api/transcribe-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Data,
              mimeType: 'audio/webm'
            })
          });
          const data = await res.json();
          if (res.ok && data.transcription) {
            setInputText(prev => (prev ? `${prev} ${data.transcription}` : data.transcription));
          }
        } catch (innerErr) {
          console.error('Transcription upload error:', innerErr);
        } finally {
          setIsTranscribing(false);
        }
      };
    } catch (err) {
      console.error('Transcription error:', err);
      setIsTranscribing(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-4xl w-full h-[88vh] shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Top Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-red-950 via-slate-900 to-slate-900 border-b border-red-800/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-700 flex items-center justify-center text-white shadow-md">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white">Coach Carrière IA Suisse</h3>
                <span className="text-[10px] bg-red-600/30 text-red-300 border border-red-500/40 px-2 py-0.2 rounded-full font-semibold">
                  Multi-Turn Gemini
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Dialogue interactif adapté au marché de l'emploi romand & exigences ORP
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Controls Bar: Role Selector & Model Choice */}
        <div className="bg-slate-950/80 px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
          {/* Role selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-400 font-medium">Rôle du Coach :</span>
            <button
              onClick={() => setSelectedRole('strategist')}
              className={`px-3 py-1 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedRole === 'strategist'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Stratège Romandie / ORP</span>
            </button>

            <button
              onClick={() => setSelectedRole('tech_recruiter')}
              className={`px-3 py-1 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedRole === 'tech_recruiter'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              <span>Lead Recruteur EPFL</span>
            </button>

            <button
              onClick={() => setSelectedRole('hr_director')}
              className={`px-3 py-1 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedRole === 'hr_director'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>RH Culture Consensus</span>
            </button>
          </div>

          {/* Model selection */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Modèle :</span>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setSelectedModel('gemini-4-argon')}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  selectedModel === 'gemini-4-argon' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Tâches complexes, raisonnement avancé et stratégie salariale pointue"
              >
                Argon (Avancé)
              </button>
              <button
                onClick={() => setSelectedModel('gemini-3.8-flash')}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  selectedModel === 'gemini-3.8-flash' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Recommandé : rapide, équilibré et complet"
              >
                Flash 3.8
              </button>
              <button
                onClick={() => setSelectedModel('gemini-3.1-flash-lite')}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  selectedModel === 'gemini-3.1-flash-lite' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Ultra-rapide pour des réponses instantanées"
              >
                Lite (Rapide)
              </button>
            </div>
          </div>
        </div>

        {/* Messages Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-800 border border-slate-700 text-red-400'
                }`}
              >
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`group relative max-w-[82%] sm:max-w-[75%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-red-600 to-rose-700 text-white rounded-tr-none shadow-md'
                    : 'bg-slate-800/90 border border-slate-700/80 text-slate-200 rounded-tl-none shadow-sm'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.text}</div>

                <div className="mt-2 pt-1 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex items-center gap-2">
                    <span>{msg.timestamp}</span>
                    {msg.modelUsed && (
                      <span className="font-mono text-[9px] bg-slate-900/60 px-1.5 py-0.2 rounded border border-slate-700/60">
                        {msg.modelUsed}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleCopy(msg.id, msg.text)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-300 hover:text-white p-1"
                    title="Copier le message"
                  >
                    {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-red-400 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl rounded-tl-none p-4 text-xs text-slate-300 flex items-center gap-2 shadow-sm">
                <RefreshCw className="w-4 h-4 text-red-400 animate-spin" />
                <span>Le coach formule sa recommandation suisse...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input & Voice Controls Bar */}
        <div className="p-4 bg-slate-950/90 border-t border-slate-800/80 space-y-2 shrink-0">
          {/* Quick Prompts */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
            <button
              onClick={() => handleSendMessage("Comment formuler l'Option C pour négocier mon salaire sans donner de chiffre brut ?")}
              className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-800 whitespace-nowrap cursor-pointer transition-colors"
            >
              🇨🇭 Posture Option C
            </button>
            <button
              onClick={() => handleSendMessage("Quelles sont les 3 questions STAR typiques posées chez Nestlé et Vaudoise Assurances ?")}
              className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-800 whitespace-nowrap cursor-pointer transition-colors"
            >
              🎯 Questions STAR Romandie
            </button>
            <button
              onClick={() => handleSendMessage("Mon conseiller ORP me demande 10 preuves valables ce mois-ci, que dois-je vérifier ?")}
              className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-800 whitespace-nowrap cursor-pointer transition-colors"
            >
              📋 Validation ORP Vaud
            </button>
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            {/* Audio Recording Button with Gemini-3.5-transcribe */}
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isTranscribing}
              className={`p-3 rounded-xl border transition-all cursor-pointer shrink-0 ${
                isRecording
                  ? 'bg-red-600 text-white border-red-500 animate-pulse'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
              title={isRecording ? 'Arrêter et transcrire' : 'Parler au microphone (Transcription Gemini 3.5)'}
            >
              {isTranscribing ? (
                <RefreshCw className="w-5 h-5 text-amber-400 animate-spin" />
              ) : isRecording ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5 text-red-400" />
              )}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={
                isRecording
                  ? "Enregistrement en cours... Parlez au micro"
                  : isTranscribing
                  ? "Transcription audio avec Gemini 3.5 en cours..."
                  : "Posez votre question sur votre carrière, un entretien ou l'ORP..."
              }
              disabled={isLoading || isRecording}
              className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition-colors"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:hover:bg-red-600 text-white p-3 rounded-xl shadow-md transition-all cursor-pointer shrink-0"
              title="Envoyer le message"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
