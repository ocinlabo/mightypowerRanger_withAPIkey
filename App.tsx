
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { CharacterRole, AppStatus, CharacterOption } from './types';
import { CHARACTER_OPTIONS } from './constants';
import { morphImage, editMorphedImage } from './services/geminiService';
import { 
  Shield, 
  Skull, 
  Upload, 
  Zap, 
  RefreshCw, 
  AlertCircle, 
  Download,
  Wand2,
  ChevronRight,
  Sparkles,
  User,
  Info,
  Key,
  ExternalLink
} from 'lucide-react';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>('IDLE');
  const [role, setRole] = useState<CharacterRole>(CharacterRole.RANGER);
  const [selectedCharId, setSelectedCharId] = useState<string>(CHARACTER_OPTIONS[0].id);
  const [showFace, setShowFace] = useState<boolean>(false);
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check if API key is already selected on mount
  useEffect(() => {
    const checkKey = async () => {
      // @ts-ignore
      const selected = await window.aistudio.hasSelectedApiKey();
      setHasKey(selected);
    };
    checkKey();
  }, []);

  const handleOpenKeySelector = async () => {
    // @ts-ignore
    await window.aistudio.openSelectKey();
    // Assume success as per race condition rules
    setHasKey(true);
    setError(null);
  };

  const filteredCharacters = CHARACTER_OPTIONS.filter(c => c.role === role);
  const activeChar = CHARACTER_OPTIONS.find(c => c.id === selectedCharId) || filteredCharacters[0];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSourceImage(reader.result as string);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMorph = async () => {
    if (!hasKey) {
      setError("Please select an API Key first using the button in the header.");
      return;
    }
    if (!sourceImage) {
      setError("Please upload a reference photo first!");
      return;
    }
    
    setStatus('GENERATING');
    setError(null);
    try {
      const result = await morphImage(sourceImage, activeChar.name, role, showFace);
      setResultImage(result);
      setStatus('IDLE');
    } catch (err: any) {
      if (err.message === "API_KEY_INVALID") {
        setError("Your API key is invalid or not found. Please re-select or add a new key.");
        setHasKey(false);
        handleOpenKeySelector();
      } else if (err.message === "API_KEY_MISSING") {
        setError("No API key detected. Please configure your key.");
        handleOpenKeySelector();
      } else {
        setError(err.message || "Morphing sequence interrupted.");
      }
      setStatus('ERROR');
    }
  };

  const handleEdit = async () => {
    if (!resultImage || !editPrompt) return;
    
    setStatus('EDITING');
    try {
      const result = await editMorphedImage(resultImage, editPrompt);
      setResultImage(result);
      setEditPrompt('');
      setStatus('IDLE');
    } catch (err: any) {
      if (err.message === "API_KEY_INVALID") {
        setError("API key error. Re-selecting...");
        handleOpenKeySelector();
      } else {
        setError(err.message || "Refinement failed.");
      }
      setStatus('ERROR');
    }
  };

  const downloadResult = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `morphed-${activeChar.id}.png`;
    link.click();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:py-12">
      {/* Header with API Key Management */}
      <header className="mb-12 text-center space-y-4">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-slate-400">
            <span className={`w-2 h-2 rounded-full ${hasKey ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
            {hasKey ? 'GRID KEY ACTIVE' : 'GRID KEY OFFLINE'}
          </div>
          
          <button 
            onClick={handleOpenKeySelector}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-xs font-bold transition-all shadow-lg shadow-blue-900/20"
          >
            <Key size={14} />
            <span>CONFIGURE API KEYS (ADD/BACKUP)</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 font-medium text-sm animate-pulse">
          <Zap size={16} />
          <span>CONNECTED TO THE MORPHIN GRID</span>
        </div>
        <h1 className="text-4xl md:text-6xl font-black font-orbitron tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-red-500 to-blue-500">
          MIGHTY MORPHIN AI
        </h1>
        <p className="text-slate-400 max-w-2xl mx-auto text-lg">
          Become a cinematic legend. Use your Gemini API key to bridge the gap between dimensions.
        </p>
        {!hasKey && (
          <div className="p-3 bg-red-900/20 border border-red-900/50 rounded-xl inline-block mt-4 animate-bounce">
            <p className="text-red-400 text-sm font-bold flex items-center gap-2">
              <AlertCircle size={16} />
              Required: Configure your API Key to enable Morphing Grid.
            </p>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Controls */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-slate-800/50 backdrop-blur-md border border-slate-700 p-6 rounded-2xl shadow-xl">
            <h2 className="text-xl font-bold font-orbitron mb-6 flex items-center gap-2 uppercase tracking-tight text-white">
              <Zap className="text-yellow-500" size={20} />
              Morphing Sequence
            </h2>

            {/* Role Selection */}
            <div className="space-y-4 mb-8">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">1. Select Allegiance</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setRole(CharacterRole.RANGER);
                    const firstRanger = CHARACTER_OPTIONS.find(c => c.role === CharacterRole.RANGER);
                    if (firstRanger) setSelectedCharId(firstRanger.id);
                  }}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                    role === CharacterRole.RANGER 
                    ? 'bg-blue-600/20 border-blue-500 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.3)]' 
                    : 'bg-slate-900/50 border-slate-700 text-slate-500 hover:border-slate-500'
                  }`}
                >
                  <Shield size={24} />
                  <span className="font-bold text-xs">RANGER</span>
                </button>
                <button
                  onClick={() => {
                    setRole(CharacterRole.VILLAIN);
                    const firstVillain = CHARACTER_OPTIONS.find(c => c.role === CharacterRole.VILLAIN);
                    if (firstVillain) setSelectedCharId(firstVillain.id);
                  }}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                    role === CharacterRole.VILLAIN 
                    ? 'bg-red-600/20 border-red-500 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)]' 
                    : 'bg-slate-900/50 border-slate-700 text-slate-500 hover:border-slate-500'
                  }`}
                >
                  <Skull size={24} />
                  <span className="font-bold text-xs">VILLAIN</span>
                </button>
              </div>
            </div>

            {/* Character Selection */}
            <div className="space-y-4 mb-6">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">2. Choose Character</label>
              <select
                value={selectedCharId}
                onChange={(e) => setSelectedCharId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-slate-100 font-bold"
              >
                {filteredCharacters.map(char => (
                  <option key={char.id} value={char.id}>
                    {char.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Helmet Toggle */}
            {role === CharacterRole.RANGER && (
              <div className="mb-8 p-4 bg-slate-900/50 rounded-xl border border-slate-700/50">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-3">
                    <User size={18} className={showFace ? 'text-yellow-400' : 'text-slate-500'} />
                    <span className={`text-sm font-bold ${showFace ? 'text-slate-100' : 'text-slate-500'}`}>
                      Show Face (No Helmet)
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={showFace}
                    onChange={(e) => setShowFace(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-yellow-500 focus:ring-yellow-500"
                  />
                </label>
              </div>
            )}

            {/* Image Upload */}
            <div className="space-y-4 mb-8">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">3. Reference Subject</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`relative group cursor-pointer border-2 border-dashed rounded-xl p-8 transition-all flex flex-col items-center justify-center gap-4 ${
                  sourceImage ? 'border-green-500/50 bg-green-500/5' : 'border-slate-700 hover:border-yellow-500/50 hover:bg-yellow-500/5'
                }`}
              >
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                {sourceImage ? (
                  <img src={sourceImage} alt="Preview" className="w-32 h-32 rounded-lg object-cover border-2 border-green-500/30" />
                ) : (
                  <Upload className="text-slate-500 group-hover:text-yellow-500" size={32} />
                )}
                <p className="font-bold text-slate-300 text-sm">Upload Portrait</p>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3 text-red-400 text-sm">
                <AlertCircle size={18} className="shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* Morph Button */}
            <button
              onClick={handleMorph}
              disabled={status !== 'IDLE' || !sourceImage || !hasKey}
              className={`w-full py-5 rounded-xl font-orbitron font-bold text-lg flex flex-col items-center justify-center gap-1 transition-all ${
                status !== 'IDLE' || !sourceImage || !hasKey
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed opacity-50 shadow-none'
                : 'bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 text-white shadow-[0_0_20px_rgba(234,179,8,0.3)] hover:shadow-yellow-500/50 hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              {status === 'GENERATING' ? (
                <RefreshCw className="animate-spin" size={24} />
              ) : (
                <>
                  <Zap size={22} fill="currentColor" />
                  <span>IT'S MORPHIN TIME</span>
                </>
              )}
            </button>
            
            <a 
              href="https://ai.google.dev/gemini-api/docs/billing" 
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-4 flex items-center justify-center gap-1 text-[10px] text-slate-500 hover:text-slate-400 transition-colors uppercase tracking-widest font-bold"
            >
              Learn about API Billing & Keys <ExternalLink size={10} />
            </a>
          </section>
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-slate-800/50 backdrop-blur-md border border-slate-700 p-2 rounded-2xl shadow-xl min-h-[550px] flex flex-col overflow-hidden relative">
            
            {/* Image Canvas Area */}
            <div className="flex-1 relative rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center">
              {!resultImage && status === 'IDLE' && (
                <div className="text-center p-12 space-y-4">
                  <Zap size={64} className="mx-auto text-slate-800 animate-pulse" />
                  <h3 className="text-xl font-bold font-orbitron text-slate-500 uppercase tracking-widest">Awaiting Neural Link</h3>
                </div>
              )}

              {status === 'GENERATING' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 z-20 backdrop-blur-sm">
                  <div className="relative w-24 h-24 mb-6">
                    <div className="absolute inset-0 border-4 border-yellow-500/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-t-yellow-500 rounded-full animate-spin"></div>
                  </div>
                  <h3 className="text-2xl font-black font-orbitron text-yellow-500 animate-pulse uppercase">Morphin Grid Active</h3>
                </div>
              )}

              {resultImage && (
                <div className="w-full h-full animate-in fade-in zoom-in duration-500">
                  <img src={resultImage} alt="Morphed Result" className="w-full h-full object-contain" />
                  {status === 'EDITING' && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center">
                      <RefreshCw className="animate-spin text-yellow-500" size={48} />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Bar */}
            {resultImage && (
              <div className="p-4 bg-slate-900/50 flex flex-col md:flex-row gap-4 items-center">
                <div className="flex-1 w-full relative">
                  <input 
                    type="text"
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="Apply refinements (e.g. 'Add lightning effects')..."
                    className="w-full bg-slate-950 border border-slate-700 px-4 py-3 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-yellow-500/50"
                  />
                  <button onClick={handleEdit} className="absolute right-2 top-2 p-1.5 bg-yellow-500 text-slate-900 rounded-lg">
                    <ChevronRight size={18} />
                  </button>
                </div>
                <button 
                  onClick={downloadResult}
                  className="px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-bold text-xs flex items-center gap-2"
                >
                  <Download size={16} />
                  SAVE IDENTITY
                </button>
              </div>
            )}
          </div>
          
          <div className="bg-blue-950/20 border border-blue-900/30 p-4 rounded-2xl flex items-center gap-4">
            <Info className="text-blue-400 shrink-0" size={20} />
            <p className="text-xs text-blue-300 leading-relaxed">
              <strong>Pro-Tip:</strong> Gunakan tombol "CONFIGURE API KEYS" untuk menambahkan kunci cadangan jika Anda mencapai batas kuota (rate limit) pada kunci utama Anda.
            </p>
          </div>
        </div>
      </div>

      <footer className="mt-20 py-12 text-center">
        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.3em]">
          &copy; 2025 MIGHTY MORPHIN AI • SECURED VIA GEMINI AUTH PROTOCOL
        </p>
      </footer>
    </div>
  );
};

export default App;
