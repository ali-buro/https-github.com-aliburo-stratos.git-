
import { useState, useEffect, useCallback, useRef } from 'react';
import { HashRouter } from 'react-router-dom';
import { 
  AlertTriangle, Globe, RefreshCw, Lock, CheckCircle2, MapPin, 
  History, Clock, Zap, ShieldCheck, Layers, ChevronDown, Activity, 
  Cpu, Wifi, Server, Database, Settings, Info, Copy, LayoutPanelLeft, 
  MousePointer2, Timer, X, ExternalLink, Terminal, Maximize2, Shield,
  Search, Cloud, HardDrive, Download, Save, FolderOpen, AlertCircle
} from 'lucide-react';
import TheaterMap from './components/TheaterMap';
import AgentPipeline from './components/AgentPipeline';
import { generateGeopoliticalAnalysis, fetchRealTimeIntelligence } from './services/geminiService';
import { loadFromLocalStorage, saveToLocalStorage, downloadArchive } from './services/storageService';
import { fetchAllCloudData, saveAnalysisToCloud, saveEventsToCloud, supabase } from './services/supabaseService';
import { connectToLocalFolder, saveAnalysisToDisk, isDiskConnected, saveFullArchiveToDisk, isFileSystemApiSupported } from './services/fileSystemService';
import { THEATERS } from './constants';
import { StrategicAnalysis, RawEvent, TheaterProfile, AutomationState } from './types';

function App() {
  const [historyMap, setHistoryMap] = useState<Record<string, StrategicAnalysis[]>>({});
  const [eventLogsMap, setEventLogsMap] = useState<Record<string, RawEvent[]>>({});
  const [activeTheater, setActiveTheater] = useState<TheaterProfile>(THEATERS[0]);
  const [selectedAnalysisIndex, setSelectedAnalysisIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'ANALYSIS' | 'SCENARIOS' | 'FACTS' | 'RAW_INTEL'>('ANALYSIS');
  const [showTheaterMenu, setShowTheaterMenu] = useState(false);
  const [showKeyHelp, setShowKeyHelp] = useState(false);
  const [showDataControl, setShowDataControl] = useState(false);
  const [isDiskSyncActive, setIsDiskSyncActive] = useState(false);
  const [isLinkingDisk, setIsLinkingDisk] = useState(false);
  const [autoDownloadMode, setAutoDownloadMode] = useState(false);

  const [automation, setAutomation] = useState<AutomationState>({
    isScanning: false,
    lastGlobalSync: new Date().toISOString(),
    activeTasks: []
  });

  const [timeLeft, setTimeLeft] = useState(0);
  const cooldownRef = useRef<number>(0);
  const globalScanLock = useRef<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      if (now < cooldownRef.current) {
        setTimeLeft(Math.ceil((cooldownRef.current - now) / 1000));
      } else if (timeLeft > 0) {
        setTimeLeft(0);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const syncData = useCallback(async () => {
    if (supabase) {
      const cloudData = await fetchAllCloudData();
      if (cloudData) {
        setHistoryMap(cloudData.historyMap);
        setEventLogsMap(cloudData.eventLogsMap);
        let latest = 0;
        Object.values(cloudData.historyMap).forEach(list => {
          if (list[0]) {
            const d = new Date(list[0].lastUpdated).getTime();
            if (d > latest) latest = d;
          }
        });
        if (latest > 0) {
          setAutomation(prev => ({ ...prev, lastGlobalSync: new Date(latest).toISOString() }));
        }
      }
    } else {
      const saved = loadFromLocalStorage();
      if (saved) {
        setHistoryMap(saved.history || {});
        setEventLogsMap(saved.eventLogs || {});
      }
    }
  }, []);

  useEffect(() => {
    syncData();
  }, [syncData]);

  const handleLinkDisk = async () => {
    setIsLinkingDisk(true);
    try {
      const success = await connectToLocalFolder();
      if (success) {
        setIsDiskSyncActive(true);
        // Premier backup global automatique après liaison
        saveFullArchiveToDisk({ 
          version: 1, 
          lastSaved: new Date().toISOString(), 
          history: historyMap, 
          eventLogs: eventLogsMap 
        });
      }
    } catch (err: any) {
      console.error(err);
      alert("Erreur de liaison : " + (err.message || "L'accès au disque est bloqué par le navigateur. Essayez d'ouvrir le site en dehors de cette fenêtre ou activez le 'Téléchargement Automatique' ci-dessous."));
    } finally {
      setIsLinkingDisk(false);
    }
  };

  const runTheaterScan = useCallback(async (theater: TheaterProfile) => {
    if (!process.env.API_KEY) { setShowKeyHelp(true); return; }
    if (globalScanLock.current || Date.now() < cooldownRef.current) return;
    
    globalScanLock.current = true;
    setIsProcessing(true);

    try {
      const freshEvents = await fetchRealTimeIntelligence(theater);
      
      if (freshEvents.length > 0) {
        setEventLogsMap(prev => ({
          ...prev,
          [theater.id]: [...freshEvents, ...(prev[theater.id] || [])].slice(0, 50)
        }));
        if (supabase) saveEventsToCloud(theater.id, freshEvents);
      }

      const analysis = await generateGeopoliticalAnalysis(theater, freshEvents.length > 0 ? freshEvents : (eventLogsMap[theater.id] || []));
      analysis.id = crypto.randomUUID();

      // Affichage immédiat
      setHistoryMap(prev => {
        const newHistory = { ...prev, [theater.id]: [analysis, ...(prev[theater.id] || [])] };
        if (!supabase) saveToLocalStorage(newHistory, eventLogsMap);
        return newHistory;
      });
      setSelectedAnalysisIndex(0);
      setActiveTab('ANALYSIS');

      // SAUVEGARDE AUTOMATIQUE SUR LE DISQUE
      if (isDiskSyncActive) {
        saveAnalysisToDisk(analysis);
      } else if (autoDownloadMode) {
        // Fallback : On télécharge le fichier si le disque n'est pas lié
        const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `stratos_${theater.id}_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }

      if (supabase) saveAnalysisToCloud(analysis);

    } catch (e: any) {
      if (JSON.stringify(e).includes('429')) {
        cooldownRef.current = Date.now() + 30000;
        setTimeLeft(30);
      }
    } finally {
      globalScanLock.current = false;
      setIsProcessing(false);
      setAutomation(prev => ({ ...prev, lastGlobalSync: new Date().toISOString() }));
    }
  }, [eventLogsMap, isDiskSyncActive, autoDownloadMode]);

  const currentHistory = historyMap[activeTheater.id] || [];
  const currentEvents = eventLogsMap[activeTheater.id] || [];
  const currentAnalysis = currentHistory[selectedAnalysisIndex];
  const isCooldownActive = timeLeft > 0;

  return (
    <HashRouter>
      <div className="min-h-screen bg-[#060812] text-slate-200 font-sans flex flex-col">
        
        <header className="bg-[#0a0f1d]/90 backdrop-blur-2xl border-b border-white/5 sticky top-0 z-50 px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <Globe className="text-amber-500" size={24} />
              <h1 className="text-xl font-black brand-font text-white">STRATOS <span className="text-amber-600">INTEL</span></h1>
            </div>

            <button onClick={() => setShowTheaterMenu(!showTheaterMenu)} className="flex items-center gap-3 bg-white/5 hover:bg-white/10 px-5 py-2.5 rounded-2xl border border-white/10 transition-all">
              <Layers size={16} className="text-amber-500" />
              <div className="text-left">
                <div className="text-[8px] uppercase text-slate-500 font-black mb-1">Théâtre</div>
                <div className="text-xs font-bold text-slate-100 flex items-center gap-2">{activeTheater.name} <ChevronDown size={12} /></div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button onClick={() => setShowDataControl(true)} className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${isDiskSyncActive ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>
              <HardDrive size={16} />
              <span className="text-[10px] font-black uppercase">{isDiskSyncActive ? 'SYCHRONISÉ' : 'SAUVEGARDE'}</span>
            </button>
            <button 
              onClick={() => runTheaterScan(activeTheater)}
              disabled={isProcessing || isCooldownActive}
              className={`px-6 py-3 rounded-2xl text-[11px] font-black uppercase flex items-center gap-3 transition-all ${isCooldownActive ? 'bg-red-900/40 text-red-500' : 'bg-amber-600 hover:bg-amber-500 text-white'}`}
            >
              <RefreshCw size={14} className={isProcessing ? 'animate-spin' : ''} />
              {isProcessing ? 'SCAN...' : 'SCANNER'}
            </button>
          </div>
        </header>

        {showDataControl && (
          <div className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setShowDataControl(false)}>
            <div className="bg-[#0f172a] w-full max-w-lg rounded-[40px] border border-white/10 p-10 space-y-8" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-start">
                <h2 className="text-2xl font-black brand-font text-white flex items-center gap-3"><Database className="text-amber-500" /> STOCKAGE LOCAL</h2>
                <button onClick={() => setShowDataControl(false)} className="p-2 hover:bg-white/5 rounded-full"><X size={24} /></button>
              </div>

              <div className="space-y-4">
                <div className={`p-6 rounded-3xl border ${isDiskSyncActive ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-white/10 bg-white/5'}`}>
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-4">
                      <FolderOpen size={24} className={isDiskSyncActive ? 'text-emerald-500' : 'text-slate-500'} />
                      <div>
                        <h4 className="text-sm font-bold text-white">Liaison Disque Directe</h4>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest">{isDiskSyncActive ? 'Enregistrement automatique actif' : 'En attente de dossier'}</p>
                      </div>
                    </div>
                    {!isDiskSyncActive && (
                      <button 
                        onClick={handleLinkDisk} 
                        disabled={isLinkingDisk}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-[10px] font-black uppercase disabled:bg-slate-800"
                      >
                        {isLinkingDisk ? 'Liaison...' : 'Lier un dossier'}
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 italic">Obligatoire pour l'enregistrement automatique sans boîte de dialogue.</p>
                </div>

                <div className={`p-6 rounded-3xl border ${autoDownloadMode ? 'border-blue-500/30 bg-blue-500/5' : 'border-white/10 bg-white/5'}`}>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <Download size={24} className={autoDownloadMode ? 'text-blue-500' : 'text-slate-500'} />
                      <div>
                        <h4 className="text-sm font-bold text-white">Auto-Download (Secours)</h4>
                        <p className="text-[10px] text-slate-500 uppercase">Télécharge un fichier JSON à chaque scan</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setAutoDownloadMode(!autoDownloadMode)} 
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${autoDownloadMode ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                    >
                      {autoDownloadMode ? 'ACTIF' : 'ACTIVER'}
                    </button>
                  </div>
                </div>

                <button onClick={() => downloadArchive({ version: 1, lastSaved: new Date().toISOString(), history: historyMap, eventLogs: eventLogsMap })} className="w-full flex items-center justify-between p-6 bg-white/5 border border-white/10 rounded-3xl hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-4">
                    <Save size={24} className="text-amber-500" />
                    <div className="text-left">
                      <h4 className="text-sm font-bold text-white">Export Manuel Global</h4>
                      <p className="text-[10px] text-slate-500 uppercase">Tout l'historique en un seul clic</p>
                    </div>
                  </div>
                  <ExternalLink size={16} />
                </button>
              </div>
              
              <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-2xl flex gap-3">
                <Info size={16} className="text-amber-500 shrink-0" />
                <p className="text-[9px] text-slate-400 uppercase leading-relaxed">
                  L'enregistrement automatique nécessite que vous utilisiez Chrome ou Edge et que vous ouvriez le site directement (pas dans un éditeur).
                </p>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-8">
            {isProcessing && <AgentPipeline isProcessing={isProcessing} onComplete={() => {}} />}

            {!currentAnalysis && !isProcessing ? (
              <div className="bg-slate-900/40 border-2 border-dashed border-white/5 rounded-[40px] p-20 text-center">
                <Globe size={48} className="text-slate-700 mx-auto mb-6" />
                <h2 className="text-xl font-bold brand-font text-slate-400 mb-6">Plateforme Prête</h2>
                <button onClick={() => runTheaterScan(activeTheater)} disabled={isCooldownActive} className="px-10 py-5 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all transform hover:scale-105">Lancer la Veille</button>
              </div>
            ) : currentAnalysis && (
              <div className="space-y-8 animate-in fade-in duration-500">
                <div className="bg-slate-900/80 border border-white/10 rounded-[32px] overflow-hidden shadow-2xl">
                  <div className="px-8 py-5 bg-white/5 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Activity size={18} className="text-amber-500" />
                      <h3 className="text-[11px] font-black uppercase text-slate-400">Synthèse Stratégique</h3>
                    </div>
                    <div className={`text-base font-black font-mono ${currentAnalysis.tensionLevel > 70 ? 'text-red-500' : 'text-amber-500'}`}>{currentAnalysis.tensionLevel}% TENSION</div>
                  </div>
                  <div className="p-10 text-lg font-serif leading-relaxed text-slate-200/90 italic">
                    "{currentAnalysis.context}"
                  </div>
                </div>

                <div className="bg-white/5 p-1.5 rounded-3xl border border-white/10 flex gap-2">
                  <button onClick={() => setActiveTab('ANALYSIS')} className={`flex-1 py-4 text-[11px] font-black uppercase rounded-2xl transition-all ${activeTab === 'ANALYSIS' ? 'bg-amber-600 text-slate-950' : 'text-slate-500'}`}>Analyse</button>
                  <button onClick={() => setActiveTab('SCENARIOS')} className={`flex-1 py-4 text-[11px] font-black uppercase rounded-2xl transition-all ${activeTab === 'SCENARIOS' ? 'bg-amber-600 text-slate-950' : 'text-slate-500'}`}>Prospective</button>
                  <button onClick={() => setActiveTab('RAW_INTEL')} className={`flex-1 py-4 text-[11px] font-black uppercase rounded-2xl transition-all ${activeTab === 'RAW_INTEL' ? 'bg-amber-600 text-slate-950' : 'text-slate-500'}`}>Intel ({currentEvents.length})</button>
                </div>

                <div className="min-h-[400px]">
                  {activeTab === 'ANALYSIS' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div className="bg-[#111827] p-8 rounded-[32px] border border-white/5">
                          <h4 className="text-[10px] font-black text-blue-500 uppercase mb-6">Objectifs Détectés</h4>
                          <ul className="space-y-4">{(currentAnalysis.dynamics?.objectives || []).map((o, i) => (<li key={i} className="text-xs text-slate-400 bg-white/5 p-4 rounded-xl">{o}</li>))}</ul>
                       </div>
                       <div className="bg-[#111827] p-8 rounded-[32px] border border-white/5">
                          <h4 className="text-[10px] font-black text-red-500 uppercase mb-6">Facteurs Bloquants</h4>
                          <ul className="space-y-4">{(currentAnalysis.dynamics?.constraints || []).map((c, i) => (<li key={i} className="text-xs text-slate-400 bg-white/5 p-4 rounded-xl">{c}</li>))}</ul>
                       </div>
                    </div>
                  )}

                  {activeTab === 'RAW_INTEL' && (
                    <div className="space-y-4">
                       {currentEvents.map(e => (
                         <div key={e.id} className="bg-[#111827] border border-white/5 p-6 rounded-2xl">
                           <div className="flex justify-between items-center mb-4 text-[10px] uppercase font-black text-slate-500">
                             <span className="text-amber-500">{e.type}</span>
                             <span>{e.location}</span>
                           </div>
                           <p className="text-sm text-slate-200 font-mono italic">"{e.content}"</p>
                           <div className="mt-4 flex justify-between items-center text-[9px] text-slate-500 font-bold">
                             <span>Source: {e.source}</span>
                             {e.url && <a href={e.url} target="_blank" className="text-amber-500">LIEN SOURCE</a>}
                           </div>
                         </div>
                       ))}
                    </div>
                  )}

                  {activeTab === 'SCENARIOS' && (
                    <div className="space-y-6">
                       {(currentAnalysis.scenarios || []).map((s, i) => (
                         <div key={i} className="bg-[#111827] p-8 rounded-3xl border border-white/5">
                           <div className="flex justify-between items-start mb-4 uppercase font-black">
                             <div><span className="text-[9px] text-blue-400">{s.type}</span><h4 className="text-xl text-white mt-1">{s.name}</h4></div>
                             <span className="text-[10px] px-3 py-1 bg-white/10 rounded">{s.probability}</span>
                           </div>
                           <p className="text-sm text-slate-400 italic">"{s.description}"</p>
                         </div>
                       ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-10">
            <TheaterMap theater={activeTheater} events={currentEvents} />
            <div className="bg-[#111827] border border-white/5 p-8 rounded-[32px]">
              <h3 className="text-[10px] font-black text-slate-500 uppercase mb-8 flex items-center gap-3"><ShieldCheck size={18} className="text-amber-500" /> Axiomes Stratégiques</h3>
              <div className="space-y-4">
                {activeTheater.axioms.map((a, i) => (
                  <div key={i} className="p-4 bg-white/2 rounded-2xl text-[11px] text-slate-400 border border-white/5">{a}</div>
                ))}
              </div>
            </div>

            {isHistoryOpen && (
              <div className="bg-[#0f172a] border border-white/10 rounded-[32px] p-8 shadow-2xl max-h-[50vh] overflow-y-auto">
                <h3 className="text-[11px] font-black text-amber-500 uppercase mb-6">Archive</h3>
                <div className="space-y-3">
                  {currentHistory.map((h, idx) => (
                    <button key={idx} onClick={() => setSelectedAnalysisIndex(idx)} className={`w-full text-left p-4 rounded-2xl border transition-all ${idx === selectedAnalysisIndex ? 'bg-amber-600/10 border-amber-500' : 'bg-white/2 border-white/5'}`}>
                      <div className="text-[10px] font-mono text-slate-500 mb-1">{new Date(h.lastUpdated).toLocaleString()}</div>
                      <div className="text-[11px] text-slate-300 font-bold line-clamp-1 italic">"{h.context.slice(0, 50)}..."</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="h-10 bg-[#0a0f1d] border-t border-white/5 px-6 flex items-center justify-between text-[9px] font-black text-slate-500 uppercase tracking-widest">
           <div className="flex gap-6 items-center">
             <div className="flex items-center gap-2"><div className={`w-1.5 h-1.5 rounded-full ${supabase ? 'bg-emerald-500' : 'bg-slate-700'}`}></div> SUPABASE</div>
             <div className="flex items-center gap-2"><HardDrive size={10} className={isDiskSyncActive ? 'text-emerald-500' : ''}/> SYNC DISQUE: {isDiskSyncActive ? 'ACTIF' : autoDownloadMode ? 'AUTO-DL' : 'OFF'}</div>
           </div>
           <div>STRATOS v2.8 // AUTO-SYNC ENABLED</div>
        </footer>
      </div>
    </HashRouter>
  );
}

export default App;
