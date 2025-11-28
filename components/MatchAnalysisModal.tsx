
import React from 'react';
import { MatchData, Prediction } from '../types';
import { X, TrendingUp, Shield, Activity, Target, Trophy, BrainCircuit } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';

interface MatchAnalysisModalProps {
  match: MatchData;
  prediction: Prediction | undefined;
  onClose: () => void;
}

const MatchAnalysisModal: React.FC<MatchAnalysisModalProps> = ({ match, prediction, onClose }) => {
  if (!match) return null;

  // Mock Probability Data if not available from prediction
  const winProb = prediction ? prediction.confidenceScore : 50;
  const drawProb = 25; // approximated
  const loseProb = 100 - winProb - drawProb;

  const pieData = [
    { name: 'Win', value: winProb },
    { name: 'Draw', value: drawProb },
    { name: 'Loss', value: loseProb < 0 ? 0 : loseProb },
  ];

  const COLORS = ['#10b981', '#cbd5e1', '#ef4444'];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>

      {/* Modal Content */}
      <div className="bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center sticky top-0 z-10">
            <div className="flex items-center gap-2">
                <div className="bg-emerald-500/20 p-1.5 rounded text-emerald-400">
                    <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-white font-bold text-lg leading-none">Pro Analysis</h2>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">Powered by Gemini 2.5</p>
                </div>
            </div>
            <button onClick={onClose} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
            </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-6 custom-scrollbar">
            
            {/* Matchup Header */}
            <div className="flex justify-between items-center bg-slate-800/50 p-6 rounded-xl border border-slate-700/50">
                <div className="text-center flex-1">
                    <div className="w-16 h-16 mx-auto mb-2 bg-slate-800 rounded-full flex items-center justify-center border-2 border-slate-600 shadow-lg">
                        {match.homeLogo ? <img src={match.homeLogo} className="w-full h-full object-cover rounded-full" /> : <span className="font-bold text-xl">{match.homeTeam.substring(0,2)}</span>}
                    </div>
                    <h3 className="font-bold text-white text-lg">{match.homeTeam}</h3>
                    <p className="text-xs text-slate-400 mt-1">{match.stats.homeForm}</p>
                </div>
                <div className="px-4 text-center">
                    <p className="text-slate-500 font-bold mb-1">{match.league}</p>
                    <div className="text-2xl font-black italic text-slate-300">VS</div>
                    <p className="text-emerald-400 font-mono text-sm mt-1">{new Date(match.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                </div>
                <div className="text-center flex-1">
                    <div className="w-16 h-16 mx-auto mb-2 bg-slate-800 rounded-full flex items-center justify-center border-2 border-slate-600 shadow-lg">
                        {match.awayLogo ? <img src={match.awayLogo} className="w-full h-full object-cover rounded-full" /> : <span className="font-bold text-xl">{match.awayTeam.substring(0,2)}</span>}
                    </div>
                    <h3 className="font-bold text-white text-lg">{match.awayTeam}</h3>
                    <p className="text-xs text-slate-400 mt-1">{match.stats.awayForm}</p>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                
                {/* Left Column: Stats & Prediction */}
                <div className="space-y-6">
                    {/* Primary Prediction */}
                    <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-emerald-500/30 rounded-xl p-5 shadow-[0_0_20px_rgba(16,185,129,0.1)] relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-3 opacity-5"><Trophy className="w-24 h-24" /></div>
                        <p className="text-xs text-emerald-400 font-bold uppercase tracking-wider mb-1">AI Recommendation</p>
                        <h3 className="text-2xl font-black text-white mb-2">{prediction?.selection || "Analysis Pending"}</h3>
                        <div className="flex gap-2 mb-4">
                            <span className="bg-slate-950 text-white px-2 py-1 rounded text-sm font-mono border border-slate-700">{prediction?.estimatedOdds.toFixed(2) || "-.--"} Odds</span>
                            <span className={`px-2 py-1 rounded text-sm font-bold ${prediction?.riskLevel === 'Low' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>{prediction?.riskLevel} Risk</span>
                        </div>
                        <p className="text-slate-300 text-sm leading-relaxed border-t border-slate-700/50 pt-3">
                            {prediction?.reasoning || "Please run the scout to generate detailed reasoning for this match."}
                        </p>
                    </div>

                    {/* Pro Tip & Score */}
                    {prediction && (
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                                <div className="flex items-center gap-2 mb-2 text-blue-400">
                                    <Target className="w-4 h-4" />
                                    <span className="text-xs font-bold uppercase">Correct Score</span>
                                </div>
                                <p className="text-2xl font-black text-white">{prediction.correctScorePrediction || "N/A"}</p>
                            </div>
                            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                                <div className="flex items-center gap-2 mb-2 text-purple-400">
                                    <Activity className="w-4 h-4" />
                                    <span className="text-xs font-bold uppercase">Pro Tip</span>
                                </div>
                                <p className="text-xs text-white leading-tight font-medium">{prediction.proTip || "No extra data."}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column: Visuals */}
                <div className="space-y-6">
                    {/* Win Probability */}
                    <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 h-64 flex flex-col">
                        <h4 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Win Probability</h4>
                        <div className="flex-1 w-full h-full relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip 
                                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                                        itemStyle={{ color: '#fff' }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                            {/* Center Text */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-2xl font-black text-emerald-400">{winProb}%</span>
                                <span className="text-[10px] text-slate-500 uppercase">Confidence</span>
                            </div>
                        </div>
                        <div className="flex justify-center gap-4 mt-2">
                            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div><span className="text-xs text-slate-400">Win</span></div>
                            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-slate-300"></div><span className="text-xs text-slate-400">Draw</span></div>
                            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div><span className="text-xs text-slate-400">Loss</span></div>
                        </div>
                    </div>

                    {/* Stats Comparison (Simulated Visual) */}
                     <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
                        <h4 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2"><Shield className="w-4 h-4" /> Form Guide</h4>
                        <div className="space-y-3">
                            <div>
                                <div className="flex justify-between text-xs text-slate-400 mb-1">
                                    <span>Home Attack</span>
                                    <span>Away Defense</span>
                                </div>
                                <div className="h-2 bg-slate-700 rounded-full overflow-hidden flex">
                                    <div className="h-full bg-blue-500" style={{width: '65%'}}></div>
                                    <div className="h-full bg-red-500" style={{width: '35%'}}></div>
                                </div>
                            </div>
                            <div>
                                <div className="flex justify-between text-xs text-slate-400 mb-1">
                                    <span>H2H Dominance</span>
                                    <span>Recent Form</span>
                                </div>
                                <div className="h-2 bg-slate-700 rounded-full overflow-hidden flex">
                                    <div className="h-full bg-emerald-500" style={{width: '45%'}}></div>
                                    <div className="h-full bg-amber-500" style={{width: '55%'}}></div>
                                </div>
                            </div>
                        </div>
                     </div>
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};

export default MatchAnalysisModal;
