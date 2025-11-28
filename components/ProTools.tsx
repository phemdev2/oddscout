
import React, { useState, useEffect } from 'react';
import { Calculator, Scale, AlertCircle, RefreshCcw, ChevronDown, CheckCircle } from 'lucide-react';
import { Prediction, MatchData } from '../types';

interface ProToolsProps {
  allPredictions?: Prediction[];
  matches?: MatchData[];
}

const ProTools: React.FC<ProToolsProps> = ({ allPredictions = [], matches = [] }) => {
  const [activeTool, setActiveTool] = useState<'kelly' | 'hedging'>('kelly');

  return (
    <div className="max-w-4xl mx-auto pb-32 animate-in fade-in duration-500">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-2 mb-2">
          <Calculator className="w-8 h-8 text-blue-400" /> Pro Betting Tools
        </h2>
        <p className="text-slate-400">Professional utilities to manage bankroll and secure profits.</p>
      </div>

      <div className="flex justify-center gap-4 mb-8">
        <button
          onClick={() => setActiveTool('kelly')}
          className={`px-6 py-2 rounded-lg font-medium transition-all ${
            activeTool === 'kelly'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
              : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
          }`}
        >
          Kelly Criterion
        </button>
        <button
          onClick={() => setActiveTool('hedging')}
          className={`px-6 py-2 rounded-lg font-medium transition-all ${
            activeTool === 'hedging'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
              : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
          }`}
        >
          Arbitrage / Hedge
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-xl">
        {activeTool === 'kelly' ? (
            <KellyCalculator predictions={allPredictions} matches={matches} />
        ) : (
            <HedgingCalculator />
        )}
      </div>
    </div>
  );
};

interface KellyCalculatorProps {
    predictions: Prediction[];
    matches: MatchData[];
}

const KellyCalculator: React.FC<KellyCalculatorProps> = ({ predictions, matches }) => {
  const [bankroll, setBankroll] = useState(10000);
  const [odds, setOdds] = useState(2.0);
  const [probability, setProbability] = useState(55);
  const [fraction, setFraction] = useState(1); // 1 = Full, 0.5 = Half
  const [result, setResult] = useState<{ percentage: number; amount: number } | null>(null);
  const [selectedPredictionId, setSelectedPredictionId] = useState<string>("");

  useEffect(() => {
    // Kelly Formula: f* = (bp - q) / b
    // b = odds - 1
    // p = probability (decimal)
    // q = 1 - p
    const b = odds - 1;
    const p = probability / 100;
    const q = 1 - p;

    let fStar = (b * p - q) / b;
    
    // Apply fractional kelly
    fStar = fStar * fraction;

    if (fStar < 0) fStar = 0;

    setResult({
      percentage: fStar * 100,
      amount: bankroll * fStar
    });
  }, [bankroll, odds, probability, fraction]);

  const handlePredictionSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const predId = e.target.value;
      setSelectedPredictionId(predId);
      
      // prediction ID in select is formatted as `matchId-selection` to be unique per match
      const [mId, ...selParts] = predId.split('|');
      const selectionStr = selParts.join('|');

      const selected = predictions.find(p => p.matchId === mId && p.selection === selectionStr);
      
      if (selected) {
          setOdds(selected.estimatedOdds);
          setProbability(selected.confidenceScore);
      }
  };

  // Filter predictions to only show those with Positive Expected Value (Edge)
  // EV = (Odds * Probability%) - 100 > 0
  const fittingPredictions = predictions.filter(p => {
      const ev = (p.estimatedOdds * (p.confidenceScore / 100)) - 1;
      return ev > 0;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4 mb-6 p-4 bg-blue-900/20 border border-blue-500/20 rounded-lg">
        <AlertCircle className="w-6 h-6 text-blue-400 shrink-0" />
        <div>
          <h3 className="font-bold text-blue-400">About Kelly Criterion</h3>
          <p className="text-sm text-slate-300 mt-1">
            Mathematically calculates the optimal stake size to maximize bankroll growth while minimizing risk of ruin, based on the "Edge" you have over the bookmaker.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          
          {/* AI Match Selector */}
          {predictions.length > 0 && (
              <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                  <div className="flex justify-between items-center mb-2">
                      <label className="text-xs font-bold text-emerald-400 uppercase flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Recommended Value Picks
                      </label>
                      <span className="text-[10px] text-slate-500 bg-slate-900 px-2 py-0.5 rounded">
                          {fittingPredictions.length} High Edge Bets Found
                      </span>
                  </div>
                  <select 
                    value={selectedPredictionId}
                    onChange={handlePredictionSelect}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  >
                      <option value="">-- Select a game that fits (Positive EV) --</option>
                      {fittingPredictions.map((p, idx) => {
                          const match = matches.find(m => m.id === p.matchId);
                          const label = match ? `${match.homeTeam} vs ${match.awayTeam}` : p.matchId;
                          const ev = ((p.estimatedOdds * (p.confidenceScore / 100)) - 1) * 100;
                          
                          return (
                              <option key={idx} value={`${p.matchId}|${p.selection}`}>
                                  {label}: {p.selection} (@{p.estimatedOdds}) - Edge: +{ev.toFixed(1)}%
                              </option>
                          );
                      })}
                      {fittingPredictions.length === 0 && (
                          <option disabled>No positive value bets detected currently.</option>
                      )}
                  </select>
                  <p className="text-[10px] text-slate-500 mt-2">
                    Note: Only showing bets where Probability * Odds > 1 (Positive Edge).
                  </p>
              </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Total Bankroll (₦)</label>
            <input
              type="number"
              value={bankroll}
              onChange={(e) => setBankroll(Number(e.target.value))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Decimal Odds</label>
            <input
              type="number"
              step="0.01"
              value={odds}
              onChange={(e) => { setOdds(Number(e.target.value)); setSelectedPredictionId(""); }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">True Win Probability (%)</label>
            <input
              type="number"
              value={probability}
              onChange={(e) => { setProbability(Number(e.target.value)); setSelectedPredictionId(""); }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
            />
            <input 
               type="range" min="1" max="99" value={probability} onChange={(e) => setProbability(Number(e.target.value))}
               className="w-full mt-2 accent-blue-500"
            />
          </div>
          <div>
             <label className="block text-sm font-medium text-slate-400 mb-2">Kelly Strategy Mode</label>
             <div className="flex gap-2">
                {[1, 0.5, 0.25].map((val) => (
                    <button 
                        key={val}
                        onClick={() => setFraction(val)}
                        className={`flex-1 py-2 text-xs font-bold rounded border ${fraction === val ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'}`}
                    >
                        {val === 1 ? 'Full Kelly' : val === 0.5 ? 'Half Kelly' : 'Quarter Kelly'}
                    </button>
                ))}
             </div>
          </div>
        </div>

        <div className="bg-slate-950 rounded-xl p-6 flex flex-col justify-center items-center text-center border border-slate-800 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent pointer-events-none"></div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-widest mb-2">Recommended Stake</p>
            <div className={`text-5xl font-black mb-2 ${result && result.percentage > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                ₦{result?.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="flex items-center gap-2 text-slate-400 font-mono text-lg bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
                <span>{result?.percentage.toFixed(2)}%</span>
                <span className="text-xs text-slate-600">of bankroll</span>
            </div>
            
            {result && result.percentage <= 0 && (
                <p className="mt-4 text-red-400 text-sm font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> No Edge Detected (Negative EV)
                </p>
            )}
            {result && result.percentage > 0 && (
                <p className="mt-4 text-emerald-400 text-sm font-medium flex items-center gap-2">
                    <Scale className="w-4 h-4" /> Positive EV Detected
                </p>
            )}
        </div>
      </div>
    </div>
  );
};

const HedgingCalculator: React.FC = () => {
    const [backStake, setBackStake] = useState(1000);
    const [backOdds, setBackOdds] = useState(2.5);
    const [layOdds, setLayOdds] = useState(1.8);

    const backReturn = backStake * backOdds;
    
    // Standard Hedge (Equal Profit)
    // Hedge Stake = Back Return / Lay Odds
    const layStake = backReturn / layOdds;
    const profit = backReturn - backStake - layStake; // Actually for standard hedge: Return - Total Investment
    const totalStake = backStake + layStake;

    const roi = (profit / totalStake) * 100;

    return (
        <div className="space-y-6">
             <div className="flex items-start gap-4 mb-6 p-4 bg-purple-900/20 border border-purple-500/20 rounded-lg">
                <RefreshCcw className="w-6 h-6 text-purple-400 shrink-0" />
                <div>
                <h3 className="font-bold text-purple-400">Arbitrage & Hedging</h3>
                <p className="text-sm text-slate-300 mt-1">
                    Calculate how much to bet on the opposing outcome to guarantee a profit regardless of the result, or to mitigate loss.
                </p>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
                 <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-1">Back Stake (Initial Bet)</label>
                        <input
                            type="number"
                            value={backStake}
                            onChange={(e) => setBackStake(Number(e.target.value))}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-purple-500 outline-none"
                        />
                    </div>
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-slate-400 mb-1">Back Odds</label>
                            <input
                                type="number"
                                step="0.01"
                                value={backOdds}
                                onChange={(e) => setBackOdds(Number(e.target.value))}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-purple-500 outline-none"
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-slate-400 mb-1">Hedge Odds (Opposing)</label>
                            <input
                                type="number"
                                step="0.01"
                                value={layOdds}
                                onChange={(e) => setLayOdds(Number(e.target.value))}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-purple-500 outline-none"
                            />
                        </div>
                    </div>
                 </div>

                 <div className="bg-slate-950 rounded-xl p-6 border border-slate-800">
                     <p className="text-slate-500 text-xs font-bold uppercase mb-4 text-center">Outcome Scenarios</p>
                     
                     <div className="space-y-4">
                        <div className="flex justify-between items-center p-3 bg-slate-900 rounded-lg border border-slate-800">
                            <span className="text-sm text-slate-300">Required Hedge Stake</span>
                            <span className="font-bold text-xl text-white">₦{layStake.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                        </div>
                        
                        <div className={`flex justify-between items-center p-3 rounded-lg border ${profit >= 0 ? 'bg-emerald-900/20 border-emerald-500/20' : 'bg-red-900/20 border-red-500/20'}`}>
                            <span className="text-sm text-slate-300">Guaranteed Profit/Loss</span>
                            <span className={`font-bold text-xl ${profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                {profit >= 0 ? '+' : ''}₦{profit.toLocaleString(undefined, {maximumFractionDigits: 2})}
                            </span>
                        </div>

                        <div className="flex justify-between items-center text-xs text-slate-500 pt-2 border-t border-slate-800">
                             <span>Total Investment: ₦{(backStake + layStake).toFixed(0)}</span>
                             <span className={roi >= 0 ? 'text-emerald-500' : 'text-red-500'}>ROI: {roi.toFixed(2)}%</span>
                        </div>
                     </div>
                 </div>
            </div>
        </div>
    );
};

export default ProTools;
