import React, { useState } from 'react';
import { Prediction, MatchData, BetType, RiskLevel } from '../types';
import { ShieldCheck, TrendingUp, Plus, Check, ChevronDown, ChevronUp, AlertTriangle, Activity, Info, Zap } from 'lucide-react';

interface PredictionCardProps {
  prediction: Prediction;
  match?: MatchData;
  isSelected?: boolean;
  onToggleSelect?: (prediction: Prediction) => void;
}

const PredictionCard: React.FC<PredictionCardProps> = ({ prediction, match, isSelected = false, onToggleSelect }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const isSureBet = prediction.betType === BetType.SURE_BET;

  // Helper for team logo placeholder
  const getTeamInitials = (name: string) => name.split(' ').map(n => n[0]).join('').slice(0, 2);

  // Risk Badge Colors
  const getRiskColor = (level: RiskLevel) => {
    switch (level) {
      case RiskLevel.LOW: return 'bg-emerald-500 text-white';
      case RiskLevel.MEDIUM: return 'bg-amber-500 text-white';
      case RiskLevel.HIGH: return 'bg-red-500 text-white';
      default: return 'bg-slate-500 text-white';
    }
  };

  // Value Rating Color (Odds Quality)
  const getValueColor = (rating: number) => {
    if (rating >= 8) return 'text-emerald-400'; // High Value
    if (rating >= 5) return 'text-amber-400';   // Neutral
    return 'text-red-400';                      // Low Value
  };

  const handleSelect = () => {
    if (onToggleSelect) {
        setIsAnimating(true);
        onToggleSelect(prediction);
        setTimeout(() => setIsAnimating(false), 300);
    }
  };

  return (
    <div className={`relative group transition-all duration-300 hover:-translate-y-1 ${isAnimating ? 'scale-95' : 'scale-100'}`}>
      
      {/* Background Gradient Border Effect */}
      <div className={`absolute -inset-0.5 rounded-2xl opacity-30 blur transition duration-500 group-hover:opacity-75 ${
        isSureBet 
            ? 'bg-gradient-to-r from-emerald-500 to-cyan-500' 
            : 'bg-gradient-to-r from-amber-500 to-red-500'
      }`}></div>

      <div className="relative bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
        
        {/* KPI Strip Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-slate-950/50 border-b border-slate-800">
            <div className="flex items-center gap-2">
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${getRiskColor(prediction.riskLevel)}`}>
                    {prediction.riskLevel} Risk
                </span>
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Activity className="w-3 h-3" />
                    {prediction.volatility}
                </div>
            </div>
            <div className="flex items-center gap-1 text-xs">
                <span className="text-slate-500">Value:</span>
                <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => (
                        <div 
                            key={i} 
                            className={`w-1 h-3 rounded-sm ${i < (prediction.valueRating / 2) ? getValueColor(prediction.valueRating).replace('text-', 'bg-') : 'bg-slate-800'}`} 
                        />
                    ))}
                </div>
            </div>
        </div>

        {/* Main Content */}
        <div className="p-4">
            {/* Matchup with Logos */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-700 shrink-0">
                        {match?.homeLogo ? (
                            <img src={match.homeLogo} alt={match.homeTeam} className="w-full h-full object-cover" />
                        ) : (
                            <span className="font-bold text-xs text-slate-500">{getTeamInitials(match?.homeTeam || '')}</span>
                        )}
                    </div>
                    <div>
                         <h4 className="text-sm font-bold text-white leading-tight">{match?.homeTeam || 'Home'}</h4>
                         <p className="text-[10px] text-slate-500">Home</p>
                    </div>
                </div>

                <div className="px-2 text-slate-600 font-mono font-bold italic text-xs">VS</div>

                <div className="flex items-center gap-3 flex-1 justify-end text-right">
                    <div>
                         <h4 className="text-sm font-bold text-white leading-tight">{match?.awayTeam || 'Away'}</h4>
                         <p className="text-[10px] text-slate-500">Away</p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-700 shrink-0">
                         {match?.awayLogo ? (
                            <img src={match.awayLogo} alt={match.awayTeam} className="w-full h-full object-cover" />
                        ) : (
                            <span className="font-bold text-xs text-slate-500">{getTeamInitials(match?.awayTeam || '')}</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Prediction Box */}
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50 mb-3 relative overflow-hidden">
                <div className="flex justify-between items-center relative z-10">
                    <div>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">AI Selection</p>
                        <p className="text-lg font-black text-white">{prediction.selection}</p>
                    </div>
                    <div className={`text-xl font-bold font-mono ${getValueColor(prediction.valueRating)}`}>
                        {prediction.estimatedOdds.toFixed(2)}
                    </div>
                </div>
                {/* Subtle background pattern */}
                <div className="absolute -right-4 -bottom-4 text-slate-800/50 opacity-20 pointer-events-none">
                    <Zap className="w-20 h-20" />
                </div>
            </div>

            {/* Probability Meter */}
            <div className="mb-4">
                <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Win Probability</span>
                    <span className="text-emerald-400 font-bold">{prediction.confidenceScore}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)] transition-all duration-1000"
                        style={{ width: `${prediction.confidenceScore}%` }}
                    ></div>
                </div>
            </div>

            {/* Insights Drawer Toggle */}
            <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors py-1 border-t border-slate-800/50"
            >
                <Info className="w-3 h-3" />
                {isExpanded ? 'Hide Analysis' : 'Show AI Insight'}
                {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {/* Animated Drawer */}
            <div className={`grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100 mt-2' : 'grid-rows-[0fr] opacity-0'}`}>
                <div className="overflow-hidden">
                    <div className="bg-slate-800/30 p-3 rounded-lg border border-slate-700/50 text-sm text-slate-300 leading-relaxed relative">
                        <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/50 rounded-l-lg"></div>
                        {prediction.reasoning}
                    </div>
                </div>
            </div>
        </div>

        {/* Action Button (Floating) */}
        {onToggleSelect && (
             <button 
             onClick={(e) => { e.stopPropagation(); handleSelect(); }}
             className={`absolute top-2 right-2 p-2 rounded-full transition-all shadow-lg ${
               isSelected 
                 ? 'bg-emerald-500 text-white rotate-0' 
                 : 'bg-slate-800 text-slate-400 hover:bg-emerald-500/20 hover:text-emerald-400 -rotate-90 hover:rotate-0'
             }`}
           >
             {isSelected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
           </button>
        )}
      </div>
    </div>
  );
};

export default PredictionCard;