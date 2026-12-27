import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Image as ImageIcon,
  Video,
  Upload,
  Download,
  RefreshCw,
  X,
  Play,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Maximize2,
  Film,
  Camera
} from 'lucide-react';
import { secureFetch } from '../utils/apiClient';
import { sanitizeMediaUrl } from '../utils/security';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = ['image/png', 'image/jpeg', 'image/webp'];

interface MediaStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyAvatar?: (imageUrl: string) => void;
}

export const MediaStudioModal: React.FC<MediaStudioModalProps> = ({ isOpen, onClose, onApplyAvatar }) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'image' | 'video'>('image');

  // Image Generation / Editing State (gemini-nano-banana-2.1)
  const [imagePrompt, setImagePrompt] = useState(
    'Portrait professionnel de haute qualité d’un cadre suisse en costume élégant avec arrière-plan moderne à Lausanne.'
  );
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '3:4' | '9:16'>('1:1');
  const [selectedSourceImage, setSelectedSourceImage] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Video Generation State (veo-3.1-fast-generate-preview)
  const [videoPrompt, setVideoPrompt] = useState(
    'Présentation vidéo professionnelle et élégante d’un expert en transition de carrière à Lausanne, mouvements fluides et cinématiques.'
  );
  const [videoAspectRatio, setVideoAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [videoSourceImage, setVideoSourceImage] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoStatusMessage, setVideoStatusMessage] = useState<string>('');
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);

  const [imageStatusMessage, setImageStatusMessage] = useState<string | null>(null);

  // Handle image upload for editing (strict MIME & 5 MB cap)
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setImageStatusMessage(null);
    if (!file) return;
    if (!ALLOWED_IMAGE_MIME.includes(file.type)) {
      setImageStatusMessage('Format non autorisé : utilisez PNG, JPEG ou WebP uniquement.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageStatusMessage('Image trop volumineuse (maximum 5 Mo).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedSourceImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Generate / Edit Image via backend gemini-nano-banana-2.1 endpoint
  const handleGenerateImage = async () => {
    if (!imagePrompt.trim() || isGeneratingImage) return;
    setIsGeneratingImage(true);
    setGeneratedImage(null);
    setImageStatusMessage(null);

    try {
      const res = await secureFetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt,
          base64Image: selectedSourceImage,
          aspectRatio,
          imageSize: '1K'
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Erreur génération (${res.status})`);
      }

      if (data.imageUrl) {
        setGeneratedImage(data.imageUrl);
      }
    } catch (err: any) {
      console.error('Image gen error:', err);
      setImageStatusMessage(`Erreur lors de la création d'image : ${err.message}`);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Generate Video with Veo 3.1
  const handleGenerateVideo = async () => {
    if ((!videoPrompt.trim() && !videoSourceImage) || isGeneratingVideo) return;
    setIsGeneratingVideo(true);
    setGeneratedVideoUrl(null);
    setVideoStatusMessage('Initialisation du modèle Veo 3.1 Fast...');

    try {
      const res = await secureFetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: videoPrompt,
          base64Image: videoSourceImage,
          aspectRatio: videoAspectRatio,
          resolution: '720p'
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Erreur vidéo (${res.status})`);
      }
      if (data.mockVideoUrl) {
        // Direct mock video for instant feedback
        setGeneratedVideoUrl(data.mockVideoUrl);
        setIsGeneratingVideo(false);
        return;
      }

      if (!data.operationName) {
        throw new Error("Opération vidéo non démarrée.");
      }

      const operationName = data.operationName;
      setVideoStatusMessage('Génération cinématique en cours (rendu Veo 3.1)...');

      // Poll every 5 seconds
      const interval = setInterval(async () => {
        try {
          const statusRes = await secureFetch('/api/video-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ operationName })
          });
          const statusData = await statusRes.json();

          if (statusData.done) {
            clearInterval(interval);
            setVideoStatusMessage('Finalisation et encodage du fichier MP4...');
            setGeneratedVideoUrl(`/api/video-download?operationName=${encodeURIComponent(operationName)}`);
            setIsGeneratingVideo(false);
          }
        } catch (pollErr) {
          console.warn('Polling error:', pollErr);
        }
      }, 5000);
    } catch (err: any) {
      console.error('Video gen error:', err);
      setVideoStatusMessage(`Erreur : ${err.message}`);
      setIsGeneratingVideo(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-4xl w-full max-h-[92vh] shadow-2xl flex flex-col overflow-hidden text-white my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-red-950 via-slate-900 to-slate-900 border-b border-red-800/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-600 to-red-600 flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white">Studio Média IA (Images & Veo Vidéo)</h3>
                <span className="text-[10px] bg-red-600/30 text-red-300 border border-red-500/40 px-2 py-0.2 rounded-full font-semibold">
                  Nano Banana 2.1 & Veo 3.1
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Génération de portraits professionnels, retouche de photos de CV et animation vidéo Veo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switch */}
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center gap-1 text-xs">
              <button
                onClick={() => setActiveTab('image')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'image' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Portraits & Images</span>
              </button>
              <button
                onClick={() => setActiveTab('video')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'video' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Vidéo Veo 3</span>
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
          {activeTab === 'image' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Controls Column */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                    1. Description du Portrait / Modification voulue
                  </label>
                  <textarea
                    rows={4}
                    value={imagePrompt}
                    onChange={e => setImagePrompt(e.target.value)}
                    placeholder="Ex: Portrait professionnel d'un ingénieur EPFL avec veste bleue marine..."
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-2xl p-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                {/* Optional source image for editing */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      2. Photo existante à retoucher (Optionnel)
                    </label>
                    {selectedSourceImage && (
                      <button
                        onClick={() => setSelectedSourceImage(null)}
                        className="text-[11px] text-red-400 hover:underline cursor-pointer"
                      >
                        Retirer
                      </button>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageFileChange}
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                  />

                  {selectedSourceImage ? (
                    <div className="flex items-center gap-3 p-3 bg-slate-950 rounded-2xl border border-slate-800">
                      <img
                        src={selectedSourceImage}
                        alt="Source"
                        className="w-14 h-14 object-cover rounded-xl border border-slate-700"
                      />
                      <div className="text-xs flex-1">
                        <p className="font-semibold text-slate-200">Photo sélectionnée</p>
                        <p className="text-slate-400 text-[11px]">Le modèle Nano Banana appliquera vos retouches</p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full p-4 border-2 border-dashed border-slate-700 hover:border-slate-500 rounded-2xl bg-slate-950/40 text-slate-400 hover:text-white flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Camera className="w-5 h-5 text-red-400" />
                      <span className="text-xs font-medium">Charger une photo pour la transformer en portrait pro</span>
                    </button>
                  )}
                </div>

                {/* Aspect Ratio */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                    3. Format d'image
                  </label>
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    {(['1:1', '16:9', '3:4', '9:16'] as const).map(ratio => (
                      <button
                        key={ratio}
                        onClick={() => setAspectRatio(ratio)}
                        className={`p-2 rounded-xl font-semibold border transition-all cursor-pointer ${
                          aspectRatio === ratio
                            ? 'bg-red-600 border-red-500 text-white shadow-sm'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleGenerateImage}
                  disabled={isGeneratingImage || !imagePrompt.trim()}
                  className="w-full bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-40 text-white font-bold text-xs sm:text-sm py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isGeneratingImage ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Génération avec gemini-nano-banana-2.1...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{selectedSourceImage ? "Retoucher le portrait" : "Générer le portrait pro"}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Preview Column */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Aperçu du Rendu Haute Définition
                </span>

                <div className="aspect-square w-full rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shadow-inner relative">
                  {generatedImage ? (
                    <img
                      src={generatedImage}
                      alt="Portrait généré"
                      className="w-full h-full object-cover rounded-2xl"
                    />
                  ) : isGeneratingImage ? (
                    <div className="text-center p-6 space-y-2">
                      <RefreshCw className="w-8 h-8 text-red-500 animate-spin mx-auto" />
                      <p className="text-xs text-slate-300 font-medium">Création de votre portrait studio en cours...</p>
                      <p className="text-[11px] text-slate-500">Optimisation pour le standard des recruteurs suisses</p>
                    </div>
                  ) : (
                    <div className="text-center p-6 text-slate-500 space-y-1">
                      <ImageIcon className="w-10 h-10 mx-auto text-slate-600" />
                      <p className="text-xs">Le portrait généré apparaîtra ici</p>
                    </div>
                  )}
                </div>

                {imageStatusMessage && (
                  <p className="text-xs text-amber-300 bg-amber-950/50 border border-amber-800/60 px-3 py-2 rounded-xl">
                    {imageStatusMessage}
                  </p>
                )}

                {generatedImage && (
                  <div className="flex items-center gap-2 pt-1">
                    <a
                      href={sanitizeMediaUrl(generatedImage)}
                      download="portrait_professionnel_suisse.png"
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded-xl border border-slate-700 flex items-center justify-center gap-1.5 font-semibold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Télécharger</span>
                    </a>

                    {onApplyAvatar && (
                      <button
                        onClick={() => {
                          onApplyAvatar(sanitizeMediaUrl(generatedImage));
                          setImageStatusMessage("Votre nouveau portrait a été appliqué à votre profil maître !");
                        }}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Appliquer au profil CV</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'video' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Video Controls Column */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                    1. Prompt de la vidéo Veo 3.1
                  </label>
                  <textarea
                    rows={3}
                    value={videoPrompt}
                    onChange={e => setVideoPrompt(e.target.value)}
                    placeholder="Décrivez l'animation vidéo ou le pitch professionnel..."
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-2xl p-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                {/* Image to Video Upload */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      2. Photo de départ à animer en vidéo (Optionnel)
                    </label>
                    {videoSourceImage && (
                      <button
                        onClick={() => setVideoSourceImage(null)}
                        className="text-[11px] text-red-400 hover:underline cursor-pointer"
                      >
                        Retirer
                      </button>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={videoFileInputRef}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (!ALLOWED_IMAGE_MIME.includes(file.type)) {
                        setVideoStatusMessage('Format non autorisé : utilisez PNG, JPEG ou WebP.');
                        return;
                      }
                      if (file.size > MAX_IMAGE_BYTES) {
                        setVideoStatusMessage('Image trop volumineuse (maximum 5 Mo).');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setVideoSourceImage(reader.result as string);
                      reader.readAsDataURL(file);
                    }}
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                  />

                  {videoSourceImage ? (
                    <div className="flex items-center gap-3 p-3 bg-slate-950 rounded-2xl border border-slate-800">
                      <img
                        src={videoSourceImage}
                        alt="Video Source"
                        className="w-14 h-14 object-cover rounded-xl border border-slate-700"
                      />
                      <div className="text-xs flex-1">
                        <p className="font-semibold text-slate-200">Image sélectionnée</p>
                        <p className="text-slate-400 text-[11px]">Veo 3.1 animera cette photo avec mouvements naturels</p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => videoFileInputRef.current?.click()}
                      className="w-full p-4 border-2 border-dashed border-slate-700 hover:border-slate-500 rounded-2xl bg-slate-950/40 text-slate-400 hover:text-white flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Upload className="w-5 h-5 text-amber-400" />
                      <span className="text-xs font-medium">Charger une photo pour l'animer en vidéo (Veo Image-to-Video)</span>
                    </button>
                  )}
                </div>

                {/* Aspect ratio */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                    3. Ratio vidéo
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      onClick={() => setVideoAspectRatio('16:9')}
                      className={`p-2.5 rounded-xl font-semibold border transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        videoAspectRatio === '16:9'
                          ? 'bg-red-600 border-red-500 text-white shadow-sm'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>16:9 Paysage (Desktop/Pitch)</span>
                    </button>
                    <button
                      onClick={() => setVideoAspectRatio('9:16')}
                      className={`p-2.5 rounded-xl font-semibold border transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        videoAspectRatio === '9:16'
                          ? 'bg-red-600 border-red-500 text-white shadow-sm'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>9:16 Portrait (Mobile)</span>
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleGenerateVideo}
                  disabled={isGeneratingVideo || (!videoPrompt.trim() && !videoSourceImage)}
                  className="w-full bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 active:scale-95 disabled:opacity-40 text-white font-bold text-xs sm:text-sm py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isGeneratingVideo ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Génération Veo en cours...</span>
                    </>
                  ) : (
                    <>
                      <Film className="w-4 h-4" />
                      <span>Lancer la génération Veo 3.1</span>
                    </>
                  )}
                </button>

                {videoStatusMessage && (
                  <p className="text-xs text-amber-300 text-center animate-pulse font-mono">
                    {videoStatusMessage}
                  </p>
                )}
              </div>

              {/* Video Player Display */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Aperçu du Lecteur Vidéo Veo
                </span>

                <div className="aspect-video w-full rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shadow-inner relative">
                  {generatedVideoUrl ? (
                    <video
                      controls
                      autoPlay
                      loop
                      src={generatedVideoUrl}
                      className="w-full h-full object-contain rounded-2xl"
                    />
                  ) : isGeneratingVideo ? (
                    <div className="text-center p-6 space-y-3">
                      <RefreshCw className="w-8 h-8 text-amber-500 animate-spin mx-auto" />
                      <p className="text-xs text-slate-200 font-semibold">{videoStatusMessage}</p>
                      <p className="text-[11px] text-slate-500">
                        La génération de vidéo cinématique par IA peut prendre quelques instants.
                      </p>
                    </div>
                  ) : (
                    <div className="text-center p-6 text-slate-500 space-y-1">
                      <Video className="w-10 h-10 mx-auto text-slate-600" />
                      <p className="text-xs">La vidéo générée par Veo 3 apparaîtra ici</p>
                    </div>
                  )}
                </div>

                {generatedVideoUrl && (
                  <a
                    href={sanitizeMediaUrl(generatedVideoUrl)}
                    download="pitch_video_veo_3.mp4"
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded-xl border border-slate-700 flex items-center justify-center gap-1.5 font-semibold transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger la vidéo MP4</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
