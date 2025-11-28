
import React, { useEffect, useState, useCallback } from 'react';
import Header from './components/Header';
import MatchCard from './components/MatchCard';
import PredictionCard from './components/PredictionCard';
import BetSlip from './components/BetSlip';
import MatchAnalysisModal from './components/MatchAnalysisModal';
import ProTools from './components/ProTools';
import { fetchUpcomingMatches } from './services/mockDataService';
import { analyzeMatchesWithGemini } from './services/geminiService';
import { saveScoutSessionToHistory, getHistory, getHistoryStats, clearHistory } from './services/historyService';
import { MatchData, ScoutReport, Prediction, HistoryRecord, BetOutcome } from './types';
import { useAuth } from './contexts/AuthContext';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, Area, AreaChart, CartesianGrid, Tooltip as RechartsTooltip, YAxis, XAxis } from 'recharts';
import { Loader2, RefreshCw, Search, BrainCircuit, Globe, ExternalLink, History, BookOpen, Settings, Shield, Trophy, FileText, Download, FileJson, Ticket, ArrowRight, Sunrise, TrendingUp, TrendingDown, Trash2, Zap, Flame, AlertTriangle, Cloud, CloudOff, Save, Key, CheckCircle2 } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('scout');
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [scoutReport, setScoutReport] = useState<ScoutReport | null>(null);
  const [sources, setSources] = useState<{title: string, uri: string}[]>([]);
  const [loadingStep, setLoadingStep] = useState<'idle' | 'scouting' | 'analyzing' | 'complete'>('idle');
  const [error, setError] = useState<string | null>(null);
  
  // Auth Integration
  const { user, isConfigured } = useAuth();
  
  // Modal State
  const [selectedMatchForAnalysis, setSelectedMatchForAnalysis] = useState<MatchData | null>(null);
  
  // History State
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Bet Slip State
  const [betSlip, setBetSlip] = useState<Prediction[]>([]);
  const [isBetSlipOpen, setIsBetSlipOpen] = useState(false);

  // Settings State
  const [firebaseConfigInput, setFirebaseConfigInput] = useState('');

  const runScoutProcess = useCallback(async () => {
    try {
      setError(null);
      setLoadingStep('scouting');
      setScoutReport(null);
      setSources([]);
      
      const { matches: upcomingMatches, sources: scoutSources } = await fetchUpcomingMatches();
      
      if (upcomingMatches.length === 0) {
         setLoadingStep('complete');
         setError("No matches found in the scouting window (next 3-6 hours). Try again later.");
         return;
      }

      setMatches(upcomingMatches);
      setSources(scoutSources);
      
      setLoadingStep('analyzing');

      if (!process.env.API_KEY) {
         throw new Error("Missing API_KEY in environment variables.");
      }

      const report = await analyzeMatchesWithGemini(upcomingMatches);
      setScoutReport(report);

      // Save to history (Cloud or Local based on user)
      await saveScoutSessionToHistory(report, upcomingMatches, user?.uid);
      
      setLoadingStep('complete');
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred while scouting.");
      setLoadingStep('complete');
    }
  }, [user]);

  // Load history when tab changes to 'history' or user changes
  useEffect(() => {
    const fetchHistory = async () => {
        if (activeTab === 'history') {
            setLoadingHistory(true);
            const records = await getHistory(user?.uid);
            setHistory(records);
            setLoadingHistory(false);
        }
    };
    fetchHistory();
  }, [activeTab, user]);

  // Initial Scout (Only runs once on mount)
  useEffect(() => {
    runScoutProcess();
  }, []); 

  const handleToggleBet = (prediction: Prediction) => {
    setBetSlip(prev => {
      const exists = prev.find(p => p.matchId === prediction.matchId && p.selection === prediction.selection);
      if (exists) {
        return prev.filter(p => p !== exists);
      } else {
        if (!isBetSlipOpen) setIsBetSlipOpen(true);
        return [...prev, prediction];
      }
    });
  };

  const handleBatchAddBets = (predictions: Prediction[]) => {
    setBetSlip(prev => {
       const newBets = [...prev];
       predictions.forEach(p => {
         if (!newBets.find(existing => existing.matchId === p.matchId && existing.selection === p.selection)) {
           newBets.push(p);
         }
       });
       return newBets;
    });
    setIsBetSlipOpen(true);
  };

  const handleRemoveBet = (prediction: Prediction) => {
    setBetSlip(prev => prev.filter(p => p !== prediction));
  };

  const handleClearHistory = async () => {
    if(window.confirm('Are you sure you want to delete all betting history?')) {
      await clearHistory(user?.uid);
      setHistory([]);
    }
  }

  const handleOpenAnalysis = (match: MatchData) => {
    setSelectedMatchForAnalysis(match);
  };

  const findPredictionForMatch = (matchId: string): Prediction | undefined => {
    if (!scoutReport) return undefined;
    const allPredictions = [
        ...scoutReport.quickPick3,
        ...scoutReport.sureBets,
        ...scoutReport.valueBets,
        ...scoutReport.tenOddsAccumulator,
        ...scoutReport.nextDayBets,
        ...scoutReport.liveUnderdogs
    ];
    return allPredictions.find(p => p.matchId === matchId);
  }
  
  // Aggregate all predictions for ProTools
  const allScoutPredictions = scoutReport ? [
    ...scoutReport.quickPick3,
    ...scoutReport.sureBets,
    ...scoutReport.valueBets,
    ...scoutReport.tenOddsAccumulator,
    ...scoutReport.nextDayBets,
    ...scoutReport.liveUnderdogs
  ] : [];

  const downloadFile = (content: string, filename: string, type: string = 'text/plain') => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPicks = () => {
    if (!scoutReport) return;
    let content = "BETSCOUT AI - SMART PICKS\n=========================\n\n";
    content += `Date: ${new Date().toLocaleString()}\n`;
    content += `Matches Scouted: ${matches.length}\n\n`;
    
    if (scoutReport.quickPick3 && scoutReport.quickPick3.length > 0) {
        content += "--- QUICK PICK 3 (HOT) ---\n";
        scoutReport.quickPick3.forEach(bet => {
            const match = matches.find(m => m.id === bet.matchId);
            content += `${match?.homeTeam} vs ${match?.awayTeam} | ${bet.selection} @ ${bet.estimatedOdds} (Score: ${bet.correctScorePrediction || 'N/A'})\n`;
        });
        content += "\n";
    }

    content += "--- SURE BETS (BANKERS) ---\n";
    scoutReport.sureBets.forEach(bet => {
        const match = matches.find(m => m.id === bet.matchId);
        content += `${match?.homeTeam} vs ${match?.awayTeam} | ${bet.selection} @ ${bet.estimatedOdds}\n`;
    });
    downloadFile(content, `BetScout_Picks_${new Date().toISOString().split('T')[0]}.txt`);
  };

  const handleDownloadTenOdds = () => {
    if (!scoutReport || !scoutReport.tenOddsAccumulator) return;
    let content = "BETSCOUT AI - DAILY 10 ODDS TICKET\n==================================\n\n";
    scoutReport.tenOddsAccumulator.forEach((bet, idx) => {
        const match = matches.find(m => m.id === bet.matchId);
        content += `MATCH ${idx + 1}: ${match?.homeTeam} vs ${match?.awayTeam}\nPICK: ${bet.selection} @ ${bet.estimatedOdds}\n\n`;
    });
    downloadFile(content, `BetScout_10_Odds_Ticket.txt`);
  };

  const handleDownloadAnalysis = () => {
    if (!scoutReport) return;
    downloadFile(scoutReport.marketAnalysis, `BetScout_Analysis.txt`);
  };

  const handleDownloadRecord = () => {
    if (!scoutReport || matches.length === 0) return;
    const record = { meta: { timestamp: new Date().toISOString() }, matches, report: scoutReport, sources };
    downloadFile(JSON.stringify(record, null, 2), `BetScout_Record_${Date.now()}.json`, 'application/json');
  };

  const handleSaveFirebaseConfig = () => {
    try {
      const config = JSON.parse(firebaseConfigInput);
      localStorage.setItem('betscout_firebase_config', JSON.stringify(config));
      alert("Configuration saved! Reloading...");
      window.location.reload();
    } catch (e) {
      alert("Invalid JSON format. Please check your config.");
    }
  };

  const handleClearFirebaseConfig = () => {
    localStorage.removeItem('betscout_firebase_config');
    alert("Configuration cleared. Reloading...");
    window.location.reload();
  };

  const chartData = scoutReport ? [
    { subject: 'Safety', A: 85, fullMark: 100 },
    { subject: 'Value', A: 65, fullMark: 100 },
    { subject: 'Odds', A: 70, fullMark: 100 },
    { subject: 'Form', A: 90, fullMark: 100 },
    { subject: 'Volume', A: 50, fullMark: 100 },
  ] : [];

  // --- View Renderers ---

  const renderTenOddsView = () => {
    if (loadingStep !== 'complete' || !scoutReport) {
      return (
         <div className="flex flex-col items-center justify-center h-64 text-center">
            {loadingStep === 'scouting' || loadingStep === 'analyzing' ? (
                <><Loader2 className="w-12 h-12 animate-spin text-emerald-400 mb-4" /><p className="text-slate-400">Generating daily safe ticket...</p></>
            ) : (
                <div className="text-slate-400"><p className="mb-4">No data available.</p><button onClick={runScoutProcess} className="bg-emerald-600 text-white px-4 py-2 rounded">Refresh</button></div>
            )}
         </div>
      );
    }
    const accumulator = scoutReport.tenOddsAccumulator || [];
    const totalOdds = accumulator.reduce((acc, bet) => acc * bet.estimatedOdds, 1);

    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 pb-32">
        <div className="text-center mb-8">
           <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-2 mb-2">
              <Ticket className="w-8 h-8 text-emerald-400" /> Daily 10 Odds Ticket
           </h2>
           <p className="text-slate-400">A curated safe accumulator focusing on Over 1.5 Goals & Double Chance.</p>
        </div>
        <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl overflow-hidden shadow-[0_0_30px_rgba(16,185,129,0.1)]">
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 flex flex-col md:flex-row justify-between items-center border-b border-slate-800 gap-4">
                <div className="text-center md:text-left">
                    <p className="text-slate-400 text-sm uppercase tracking-wider font-bold">Total Combined Odds</p>
                    <p className="text-5xl font-black text-emerald-400 tabular-nums">{totalOdds.toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={handleDownloadTenOdds} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-3 rounded-xl font-bold text-sm transition-all flex items-center gap-2 border border-slate-600"><Download className="w-5 h-5" /> Download</button>
                    <button onClick={() => handleBatchAddBets(accumulator)} className="bg-emerald-500 hover:bg-emerald-400 text-white px-8 py-3 rounded-xl font-bold text-lg shadow-lg shadow-emerald-900/40 transition-all flex items-center gap-2 group">Load to Slip <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></button>
                </div>
            </div>
            <div className="divide-y divide-slate-800">
               {accumulator.map((bet, idx) => {
                  const match = matches.find(m => m.id === bet.matchId);
                  return (
                      <div key={idx} className="p-4 md:p-6 flex flex-col md:flex-row md:items-center gap-4 hover:bg-slate-800/30 transition-colors">
                         <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                               <span className="text-xs font-bold text-slate-500 uppercase">{match?.league || 'League'}</span>
                               <span className="text-xs text-slate-500">{new Date(match?.startTime || '').toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                            </div>
                            <h3 className="text-lg font-bold text-white">{match ? `${match.homeTeam} vs ${match.awayTeam}` : 'Unknown Match'}</h3>
                            <p className="text-slate-400 text-sm mt-1">{bet.reasoning}</p>
                         </div>
                         <div className="flex items-center justify-between md:justify-end gap-4 min-w-[200px]">
                            <div className="text-right"><p className="text-xs text-slate-500 uppercase">Selection</p><p className="text-emerald-400 font-bold text-lg">{bet.selection}</p></div>
                            <div className="bg-slate-800 px-3 py-2 rounded-lg border border-slate-700"><span className="text-white font-mono font-bold">{bet.estimatedOdds.toFixed(2)}</span></div>
                         </div>
                      </div>
                  );
               })}
            </div>
        </div>
      </div>
    );
  };

  const renderLiveUnderdogView = () => {
     if (loadingStep !== 'complete' || !scoutReport) {
      return (
         <div className="flex flex-col items-center justify-center h-64 text-center">
            <Loader2 className="w-12 h-12 animate-spin text-orange-500 mb-4" /><p className="text-slate-400">Scanning for upset opportunities...</p>
         </div>
      );
    }

    const underdogs = scoutReport.liveUnderdogs || [];

    return (
       <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-32">
         <div className="text-center mb-8">
            <div className="inline-block p-3 bg-orange-500/10 rounded-full mb-4 border border-orange-500/20 animate-pulse">
                <Flame className="w-10 h-10 text-orange-500" />
            </div>
            <h2 className="text-3xl font-black text-white uppercase tracking-tight">Live Underdog Alerts</h2>
            <p className="text-slate-400 max-w-xl mx-auto mt-2">High-risk, high-reward opportunities where the underdog has a significant advantage right now.</p>
         </div>

         {underdogs.length === 0 ? (
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-12 text-center">
                <AlertTriangle className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-slate-300">No Live Alerts</h3>
                <p className="text-slate-500 mt-2">The AI did not detect any high-value upset opportunities at this moment.</p>
            </div>
         ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {underdogs.map((bet, idx) => (
                    <div key={`underdog-${idx}`} className="relative">
                        <div className="absolute -top-2 -right-2 z-10 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded shadow-lg animate-bounce">
                            ODDS {bet.estimatedOdds.toFixed(2)}
                        </div>
                        <PredictionCard 
                            prediction={bet} 
                            match={matches.find(m => m.id === bet.matchId)} 
                            isSelected={betSlip.some(b => b.matchId === bet.matchId && b.selection === bet.selection)} 
                            onToggleSelect={handleToggleBet} 
                        />
                    </div>
                ))}
             </div>
         )}
       </div>
    );
  };

  const renderNextDayView = () => {
    if (loadingStep !== 'complete' || !scoutReport) return <div className="flex flex-col items-center justify-center h-64"><Loader2 className="w-12 h-12 animate-spin text-purple-400 mb-4" /><p className="text-slate-400">Scouting tomorrow's fixtures...</p></div>;
    return (
      <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-32">
         <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div><h2 className="text-2xl font-bold text-white flex items-center gap-2"><Sunrise className="w-6 h-6 text-purple-400" /> Next Day Selection</h2><p className="text-slate-400 mt-1">Capitalize on early odds.</p></div>
            <button onClick={() => handleBatchAddBets(scoutReport.nextDayBets || [])} className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">Add All to Slip <ArrowRight className="w-4 h-4" /></button>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {scoutReport.nextDayBets?.map((bet, idx) => (
                <PredictionCard key={`next-${idx}`} prediction={bet} match={matches.find(m => m.id === bet.matchId)} isSelected={betSlip.some(b => b.matchId === bet.matchId && b.selection === bet.selection)} onToggleSelect={handleToggleBet} />
              ))}
         </div>
      </div>
    )
  };

  const renderHistoryView = () => {
    const stats = getHistoryStats(history);
    
    // Prepare chart data: Cumulative profit over time
    let cumulative = 0;
    const chartData = [...history]
      .filter(h => h.outcome !== BetOutcome.PENDING)
      .reverse()
      .map((h, i) => {
        cumulative += h.profit;
        return { name: i, profit: cumulative, label: h.matchLabel };
      });

    return (
      <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-32">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <History className="w-6 h-6 text-emerald-400" />
              Performance History
            </h2>
            <div className="flex items-center gap-2 mt-1">
                {user ? (
                    <span className="text-emerald-400 text-xs flex items-center gap-1 border border-emerald-500/30 px-2 py-0.5 rounded bg-emerald-500/10">
                        <Cloud className="w-3 h-3" /> Syncing to Cloud
                    </span>
                ) : (
                    <span className="text-slate-500 text-xs flex items-center gap-1 border border-slate-700 px-2 py-0.5 rounded">
                        <CloudOff className="w-3 h-3" /> Local Storage Only
                    </span>
                )}
                <span className="text-slate-400 text-sm">| Simulated ₦1,000 stake</span>
            </div>
          </div>
          <button 
            onClick={handleClearHistory}
            className="text-red-400 hover:text-red-300 text-sm flex items-center gap-1 px-3 py-2 rounded hover:bg-red-900/20 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Clear History
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <p className="text-slate-500 text-xs uppercase font-bold mb-1">Total Bets</p>
                <p className="text-2xl font-black text-white">{stats.totalBets}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <p className="text-slate-500 text-xs uppercase font-bold mb-1">Win Rate</p>
                <p className={`text-2xl font-black ${stats.winRate >= 60 ? 'text-emerald-400' : stats.winRate >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                  {stats.winRate.toFixed(1)}%
                </p>
            </div>
             <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <p className="text-slate-500 text-xs uppercase font-bold mb-1">Net Profit</p>
                <p className={`text-2xl font-black flex items-center gap-1 ${stats.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {stats.netProfit >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  ₦{Math.abs(stats.netProfit).toLocaleString()}
                </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <p className="text-slate-500 text-xs uppercase font-bold mb-1">ROI</p>
                <p className={`text-2xl font-black ${stats.roi >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                  {stats.roi.toFixed(1)}%
                </p>
            </div>
        </div>

        {/* Profit Chart */}
        {chartData.length > 1 && (
           <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl h-80">
              <h3 className="text-sm font-bold text-slate-400 mb-4">Cumulative Profit Curve</h3>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis hide />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(val) => `₦${val}`} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff' }}
                    formatter={(value: number) => [`₦${value.toLocaleString()}`, 'Profit']}
                    labelFormatter={() => ''}
                  />
                  <Area type="monotone" dataKey="profit" stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
           </div>
        )}

        {/* History List */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
           <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/30">
              <h3 className="text-white font-bold">Recent Activity</h3>
           </div>
           {loadingHistory ? (
                <div className="p-8 flex justify-center text-slate-500 items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" /> Loading records...
                </div>
           ) : (
                <div className="divide-y divide-slate-800 max-h-[600px] overflow-y-auto custom-scrollbar">
                    {history.length === 0 ? (
                        <div className="p-8 text-center text-slate-500">No history recorded yet. Start scouting!</div>
                    ) : (
                        history.map((item) => (
                            <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/50 transition-colors">
                            <div className="flex items-center gap-4">
                                <div className={`w-2 h-12 rounded-full shrink-0 ${
                                    item.outcome === BetOutcome.WON ? 'bg-emerald-500' : 
                                    item.outcome === BetOutcome.LOST ? 'bg-red-500' : 'bg-slate-600'
                                }`}></div>
                                <div>
                                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                                        <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                                        <span>•</span>
                                        <span>{item.betType}</span>
                                        {item.outcome === BetOutcome.PENDING && <span className="text-amber-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Pending</span>}
                                    </div>
                                    <h4 className="font-bold text-slate-200">{item.matchLabel}</h4>
                                    <p className="text-sm text-emerald-400">{item.selection} <span className="text-slate-500">@</span> {item.odds.toFixed(2)}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-6 min-w-[140px]">
                                {item.outcome !== BetOutcome.PENDING && (
                                    <div className="text-right">
                                        <p className="text-[10px] text-slate-500 uppercase">Result</p>
                                        <p className={`font-bold font-mono ${item.outcome === BetOutcome.WON ? 'text-emerald-400' : 'text-red-400'}`}>
                                        {item.outcome === BetOutcome.WON ? '+' : ''}₦{Math.abs(item.profit).toLocaleString()}
                                        </p>
                                    </div>
                                )}
                                <div className={`px-3 py-1 rounded text-xs font-bold uppercase border ${
                                    item.outcome === BetOutcome.WON ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                                    item.outcome === BetOutcome.LOST ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                                    'bg-slate-800 border-slate-700 text-slate-400'
                                }`}>
                                    {item.outcome}
                                </div>
                            </div>
                            </div>
                        ))
                    )}
                </div>
           )}
        </div>
      </div>
    );
  };

  const renderStrategiesView = () => (
    <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6 animate-in fade-in duration-500">
      <div className="col-span-2 mb-4"><h2 className="text-2xl font-bold text-white flex items-center gap-2"><BookOpen className="w-6 h-6 text-emerald-400" /> Betting Strategies</h2><p className="text-slate-400 mt-2">How our AI identifies value in the market.</p></div>
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-emerald-500/50 transition-colors"><div className="flex items-center gap-3 mb-4"><div className="p-2 bg-emerald-500/10 rounded-lg"><Shield className="w-6 h-6 text-emerald-400" /></div><h3 className="text-lg font-bold text-white">The Sure Bet</h3></div><p className="text-slate-400 text-sm leading-relaxed">Identifies high-probability outcomes where the favorite is playing at home against a bottom-tier team with poor form. Ideal for bankroll building with lower risk (Odds 1.20 - 1.50).</p></div>
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-amber-500/50 transition-colors"><div className="flex items-center gap-3 mb-4"><div className="p-2 bg-amber-500/10 rounded-lg"><Trophy className="w-6 h-6 text-amber-400" /></div><h3 className="text-lg font-bold text-white">Value Underdog</h3></div><p className="text-slate-400 text-sm leading-relaxed">Scouts for market inefficiencies where bookmakers have overpriced an underdog. We look for 'Double Chance' or 'Handicap +2' angles where the underdog has a strong defense or the favorite has key injuries.</p></div>
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-orange-500/50 transition-colors"><div className="flex items-center gap-3 mb-4"><div className="p-2 bg-orange-500/10 rounded-lg"><Flame className="w-6 h-6 text-orange-500" /></div><h3 className="text-lg font-bold text-white">Live Underdog Alert</h3></div><p className="text-slate-400 text-sm leading-relaxed">A high-risk strategy that looks for matches starting immediately where the underdog has upset potential (e.g. home field advantage, rivalries) or superior current form despite the odds.</p></div>
    </div>
  );

  const renderSettingsView = () => (
    <div className="max-w-2xl mx-auto animate-in fade-in duration-500 pb-32">
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden mb-6">
        <div className="p-6 border-b border-slate-800"><h3 className="text-lg font-bold text-white flex items-center gap-2"><Settings className="w-5 h-5 text-slate-400" /> Preferences</h3></div>
        <div className="p-6 space-y-6">
           <div className="flex items-center justify-between"><div><p className="text-white font-medium">Risk Profile</p><p className="text-xs text-slate-500">Adjust AI strictness for predictions</p></div><select className="bg-slate-800 border border-slate-700 text-white text-sm rounded-lg p-2.5 outline-none focus:border-emerald-500"><option>Conservative (Safe)</option><option>Balanced</option><option>Aggressive (Value)</option></select></div>
           <div className="flex items-center justify-between"><div><p className="text-white font-medium">Odds Format</p><p className="text-xs text-slate-500">Display odds in your preferred style</p></div><div className="flex bg-slate-800 rounded-lg p-1"><button className="px-3 py-1 bg-slate-700 rounded text-xs text-white shadow">Decimal</button><button className="px-3 py-1 text-xs text-slate-400 hover:text-white">Fractional</button></div></div>
           {user ? (
               <div className="p-4 bg-emerald-900/10 border border-emerald-500/20 rounded-lg">
                   <p className="text-sm text-emerald-400 font-medium flex items-center gap-2"><Cloud className="w-4 h-4"/> Cloud Sync Active</p>
                   <p className="text-xs text-slate-500 mt-1">Logged in as {user.email}</p>
               </div>
           ) : (
               <div className="p-4 bg-slate-800 border border-slate-700 rounded-lg">
                   <p className="text-sm text-slate-300 font-medium flex items-center gap-2"><CloudOff className="w-4 h-4"/> Local Storage Mode</p>
                   <p className="text-xs text-slate-500 mt-1">Sign in to sync your betting history.</p>
               </div>
           )}
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 bg-slate-950/30">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Key className="w-5 h-5 text-orange-400" /> 
                Firebase Configuration
            </h3>
            <p className="text-xs text-slate-500 mt-1">Required for Google Sign-In & Cloud Sync</p>
        </div>
        <div className="p-6">
            {!isConfigured ? (
                <div className="space-y-4">
                    <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex gap-2">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        <div>
                            <p className="font-bold">Missing Configuration</p>
                            <p className="text-xs mt-1">The app cannot connect to Firebase. Please paste your JSON config below.</p>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">Config JSON</label>
                        <textarea 
                            rows={6}
                            value={firebaseConfigInput}
                            onChange={(e) => setFirebaseConfigInput(e.target.value)}
                            placeholder='{ "apiKey": "AIza...", "authDomain": "..." }'
                            className="w-full bg-slate-950 text-slate-200 text-xs font-mono rounded-lg border border-slate-700 p-3 focus:border-emerald-500 outline-none"
                        />
                    </div>
                    <button 
                        onClick={handleSaveFirebaseConfig}
                        className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-lg font-bold transition-colors"
                    >
                        <Save className="w-4 h-4" /> Save Configuration
                    </button>
                    <p className="text-[10px] text-slate-500 text-center">Config is saved to your browser's Local Storage.</p>
                </div>
            ) : (
                <div className="space-y-4">
                     <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-sm flex gap-2 items-center">
                        <CheckCircle2 className="w-5 h-5" />
                        <span className="font-bold">Firebase is configured and running.</span>
                     </div>
                     <button 
                        onClick={handleClearFirebaseConfig}
                        className="text-red-400 text-xs hover:underline flex items-center gap-1 mx-auto"
                     >
                        <Trash2 className="w-3 h-3" /> Remove Configuration
                     </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-20">
      <Header activeTab={activeTab} onNavigate={setActiveTab} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeTab === 'scout' && (
          <>
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
              <div><h2 className="text-2xl font-bold text-white flex items-center gap-2"><Globe className="w-5 h-5 text-emerald-400" /> Live Global Scout</h2><p className="text-slate-400 text-sm mt-1">Real-time market analysis of matches starting soon</p></div>
              <button onClick={runScoutProcess} disabled={loadingStep === 'scouting' || loadingStep === 'analyzing'} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg border border-slate-700 transition-all disabled:opacity-50">{loadingStep === 'scouting' || loadingStep === 'analyzing' ? (<Loader2 className="w-4 h-4 animate-spin" />) : (<RefreshCw className="w-4 h-4" />)}<span>Live Refresh</span></button>
            </div>
            {error && (<div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-8 text-sm text-center">{error}</div>)}
            {loadingStep !== 'complete' && !error && (<div className="flex flex-col items-center justify-center h-64 space-y-4"><div className="relative"><div className="absolute inset-0 bg-emerald-500 blur-xl opacity-20 animate-pulse"></div><BrainCircuit className="w-16 h-16 text-emerald-400 animate-pulse relative z-10" /></div><p className="text-slate-400 font-mono text-sm animate-pulse">{loadingStep === 'scouting' ? 'Searching global fixtures & odds...' : 'Gemini AI calculating probabilities & scorelines...'}</p></div>)}
            {loadingStep === 'complete' && !error && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-4">
                  <div className="flex items-center justify-between mb-4 text-slate-300 border-b border-slate-800 pb-2"><div className="flex items-center gap-2"><Search className="w-4 h-4" /><h3 className="font-semibold">Scouted Fixtures</h3></div><span className="text-xs bg-slate-800 px-2 py-1 rounded-full">{matches.length} Found</span></div>
                  <div className="space-y-3 max-h-[800px] overflow-y-auto pr-2 custom-scrollbar">{matches.map((match, i) => (<MatchCard key={match.id || i} match={match} onAnalyze={handleOpenAnalysis} />))}</div>
                </div>
                <div className="lg:col-span-2 space-y-8 pb-32">
                  {scoutReport && (<div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-2"><button onClick={handleDownloadPicks} className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20 transition-colors text-sm font-medium"><FileText className="w-4 h-4" /> Download Picks</button><button onClick={handleDownloadAnalysis} className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg hover:bg-blue-500/20 transition-colors text-sm font-medium"><Download className="w-4 h-4" /> Analysis</button><button onClick={handleDownloadRecord} className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 text-slate-400 border border-slate-700 rounded-lg hover:bg-slate-700 hover:text-slate-200 transition-colors text-sm font-medium ml-auto"><FileJson className="w-4 h-4" /> Record (JSON)</button></div>)}
                  {scoutReport && (<div className="bg-slate-900 rounded-xl p-6 border border-slate-800 shadow-lg relative overflow-hidden"><div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none"><BrainCircuit className="w-32 h-32 text-white" /></div><div className="flex flex-col md:flex-row justify-between items-start relative z-10"><div className="flex-1 pr-4"><h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2"><BrainCircuit className="text-emerald-400 w-5 h-5" /> AI Analyst's Verdict</h3><p className="text-slate-300 text-sm leading-relaxed">{scoutReport.marketAnalysis}</p></div><div className="w-full md:w-32 h-32 mt-4 md:mt-0"><ResponsiveContainer width="100%" height="100%"><RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}><PolarGrid stroke="#334155" /><PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 9 }} /><Radar name="Confidence" dataKey="A" stroke="#10b981" fill="#10b981" fillOpacity={0.3} /></RadarChart></ResponsiveContainer></div></div></div>)}
                  
                  {/* Quick Pick 3 Section */}
                  <div>
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 bg-gradient-to-br from-orange-500 to-red-600 rounded-md shadow-lg shadow-orange-900/50">
                            <Zap className="w-4 h-4 text-white" fill="currentColor" />
                        </span>
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-red-400">Quick Pick 3 (Hot)</span>
                        <span className="ml-auto text-[10px] bg-orange-900/30 text-orange-400 px-2 py-0.5 rounded-full border border-orange-500/20">Next 3 Hours</span>
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                        {scoutReport?.quickPick3?.length > 0 ? (
                            scoutReport.quickPick3.map((prediction, idx) => (
                                <PredictionCard 
                                    key={`quick-${idx}`} 
                                    prediction={prediction} 
                                    match={matches.find(m => m.id === prediction.matchId)} 
                                    isSelected={betSlip.some(b => b.matchId === prediction.matchId && b.selection === prediction.selection)} 
                                    onToggleSelect={handleToggleBet} 
                                />
                            ))
                        ) : (
                            <div className="text-slate-500 text-sm italic bg-slate-900/50 p-4 rounded border border-slate-800 flex items-center gap-2">
                                <Loader2 className="w-4 h-4" /> No hot picks found in the immediate 3-hour window. Checking wider range...
                            </div>
                        )}
                    </div>
                  </div>

                  <div><h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><span className="w-2 h-6 bg-emerald-500 rounded-sm"></span> Sure Picks (Bankers)</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{scoutReport?.sureBets.map((prediction, idx) => (<PredictionCard key={`sure-${idx}`} prediction={prediction} match={matches.find(m => m.id === prediction.matchId)} isSelected={betSlip.some(b => b.matchId === prediction.matchId && b.selection === prediction.selection)} onToggleSelect={handleToggleBet} />))}{(!scoutReport?.sureBets || scoutReport.sureBets.length === 0) && (<div className="col-span-2 text-slate-500 text-sm italic bg-slate-900/50 p-4 rounded border border-slate-800">No absolute bankers found in the current window.</div>)}</div></div>
                  <div><h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><span className="w-2 h-6 bg-amber-500 rounded-sm"></span> Value Hunters (Underdogs & Mistakes)</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{scoutReport?.valueBets.map((prediction, idx) => (<PredictionCard key={`value-${idx}`} prediction={prediction} match={matches.find(m => m.id === prediction.matchId)} isSelected={betSlip.some(b => b.matchId === prediction.matchId && b.selection === prediction.selection)} onToggleSelect={handleToggleBet} />))}{(!scoutReport?.valueBets || scoutReport.valueBets.length === 0) && (<div className="col-span-2 text-slate-500 text-sm italic bg-slate-900/50 p-4 rounded border border-slate-800">No value bets identified at this moment.</div>)}</div></div>
                  {sources.length > 0 && (<div className="mt-8 pt-4 border-t border-slate-800"><h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Data Sources</h4><ul className="grid grid-cols-1 md:grid-cols-2 gap-2">{sources.map((source, idx) => (<li key={idx}><a href={source.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-slate-400 hover:text-emerald-400 transition-colors truncate"><ExternalLink className="w-3 h-3" />{source.title || source.uri}</a></li>))}</ul></div>)}
                </div>
              </div>
            )}
          </>
        )}
        {activeTab === 'ten-odds' && renderTenOddsView()}
        {activeTab === 'next-day' && renderNextDayView()}
        {activeTab === 'live-underdog' && renderLiveUnderdogView()}
        {activeTab === 'tools' && <ProTools allPredictions={allScoutPredictions} matches={matches} />}
        {activeTab === 'history' && renderHistoryView()}
        {activeTab === 'strategies' && renderStrategiesView()}
        {activeTab === 'settings' && renderSettingsView()}
      </main>

      {selectedMatchForAnalysis && (
        <MatchAnalysisModal 
            match={selectedMatchForAnalysis}
            prediction={findPredictionForMatch(selectedMatchForAnalysis.id)}
            onClose={() => setSelectedMatchForAnalysis(null)}
        />
      )}

      <BetSlip bets={betSlip} matches={matches} onRemove={handleRemoveBet} isOpen={isBetSlipOpen} setIsOpen={setIsBetSlipOpen} />
    </div>
  );
};

export default App;
