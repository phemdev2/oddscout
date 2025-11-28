
import React, { useState } from 'react';
import { MatchData } from '../types';
import { Clock, TrendingUp, MapPin, BarChart2 } from 'lucide-react';

interface MatchCardProps {
  match: MatchData;
  onAnalyze?: (match: MatchData) => void;
}

const MatchCard: React.FC<MatchCardProps> = ({ match, onAnalyze }) => {
  const [homeImgError, setHomeImgError] = useState(false);
  const [awayImgError, setAwayImgError] = useState(false);

  const startTime = new Date(match.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const timeUntil = Math.max(0, Math.floor((new Date(match.startTime).getTime() - Date.now()) / 60000));
  
  const getTeamInitials = (name: string) => name.split(' ').map(n => n[0]).join('').slice(0, 2);

  return (
    <div className="group bg-slate-900 rounded-xl border border-slate-800 p-4 hover:border-slate-600 transition-all duration-300 hover:shadow-[0_0_20px_rgba(16,185,129,0.1)] relative overflow-hidden">
      
      {/* Decorative background glow */}
      <div className="absolute -right-10 -top-10 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl group-hover:bg-emerald-500/10 transition-all"></div>

      <div className="flex justify-between items-center mb-4 relative z-10">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 bg-slate-800 px-2 py-1 rounded">
          {match.league}
        </span>
        <div className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/50 px-2 py-1 rounded-full border border-emerald-500/20 animate-pulse">
          <Clock className="w-3 h-3" />
          <span>{timeUntil}m</span>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4 relative z-10">
        {/* Home */}
        <div className="flex flex-col items-center flex-1 gap-2">
           <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center overflow-hidden shadow-lg group-hover:scale-110 transition-transform duration-300">
                {match.homeLogo && !homeImgError ? (
                    <img 
                      src={match.homeLogo} 
                      alt={match.homeTeam} 
                      className="w-full h-full object-cover" 
                      onError={() => setHomeImgError(true)}
                    />
                ) : (
                    <span className="text-sm font-bold text-slate-400">{getTeamInitials(match.homeTeam)}</span>
                )}
           </div>
           <div className="text-center">
             <p className="text-sm font-bold text-white leading-tight max-w-[80px] truncate" title={match.homeTeam}>{match.homeTeam}</p>
             <div className="flex justify-center gap-0.5 mt-1">
                {match.stats.homeForm.split('-').map((r, i) => (
                    <span key={i} className={`w-1 h-1 rounded-full ${r === 'W' ? 'bg-green-500' : r === 'L' ? 'bg-red-500' : 'bg-slate-600'}`}></span>
                ))}
             </div>
           </div>
        </div>

        {/* VS */}
        <div className="px-2 flex flex-col items-center">
            <span className="text-slate-600 font-black text-xl italic">VS</span>
        </div>

        {/* Away */}
        <div className="flex flex-col items-center flex-1 gap-2">
           <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center overflow-hidden shadow-lg group-hover:scale-110 transition-transform duration-300">
                {match.awayLogo && !awayImgError ? (
                    <img 
                      src={match.awayLogo} 
                      alt={match.awayTeam} 
                      className="w-full h-full object-cover" 
                      onError={() => setAwayImgError(true)}
                    />
                ) : (
                    <span className="text-sm font-bold text-slate-400">{getTeamInitials(match.awayTeam)}</span>
                )}
           </div>
           <div className="text-center">
             <p className="text-sm font-bold text-white leading-tight max-w-[80px] truncate" title={match.awayTeam}>{match.awayTeam}</p>
             <div className="flex justify-center gap-0.5 mt-1">
                {match.stats.awayForm.split('-').map((r, i) => (
                    <span key={i} className={`w-1 h-1 rounded-full ${r === 'W' ? 'bg-green-500' : r === 'L' ? 'bg-red-500' : 'bg-slate-600'}`}></span>
                ))}
             </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-2 relative z-10 mb-2">
        <div className="bg-slate-800/50 hover:bg-slate-800 p-1.5 rounded text-center border border-slate-700/50 transition-colors cursor-pointer">
            <p className="text-[10px] text-slate-500 mb-0.5">1</p>
            <p className="text-xs font-bold text-emerald-400">{match.odds.homeWin.toFixed(2)}</p>
        </div>
        <div className="bg-slate-800/50 hover:bg-slate-800 p-1.5 rounded text-center border border-slate-700/50 transition-colors cursor-pointer">
            <p className="text-[10px] text-slate-500 mb-0.5">X</p>
            <p className="text-xs font-bold text-slate-300">{match.odds.draw?.toFixed(2)}</p>
        </div>
        <div className="bg-slate-800/50 hover:bg-slate-800 p-1.5 rounded text-center border border-slate-700/50 transition-colors cursor-pointer">
            <p className="text-[10px] text-slate-500 mb-0.5">2</p>
            <p className="text-xs font-bold text-red-400">{match.odds.awayWin.toFixed(2)}</p>
        </div>
      </div>

      {onAnalyze && (
          <button 
            onClick={() => onAnalyze(match)}
            className="w-full relative z-10 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-1.5 rounded border border-slate-700 transition-colors"
          >
            <BarChart2 className="w-3 h-3" /> Analyze
          </button>
      )}
    </div>
  );
};

export default MatchCard;
