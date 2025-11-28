import React, { useState, useEffect } from 'react';
import { Prediction, MatchData } from '../types';
import { Trash2, Calculator, ChevronDown, ChevronUp, Receipt, Share2, Copy, ExternalLink, Loader2, CheckCircle2 } from 'lucide-react';

interface BetSlipProps {
  bets: Prediction[];
  matches: MatchData[];
  onRemove: (prediction: Prediction) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

const BetSlip: React.FC<BetSlipProps> = ({ bets, matches, onRemove, isOpen, setIsOpen }) => {
  const [stake, setStake] = useState<string>('1000'); // Manage as string for better input UX
  const [totalOdds, setTotalOdds] = useState<number>(0);
  const [potentialReturn, setPotentialReturn] = useState<number>(0);
  
  // Booking State
  const [isBooking, setIsBooking] = useState(false);
  const [bookingCode, setBookingCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Calculate Accumulator Odds (multiplying odds)
    const odds = bets.reduce((acc, bet) => acc * bet.estimatedOdds, 1);
    setTotalOdds(bets.length > 0 ? odds : 0);
    // Reset booking code when bets change
    setBookingCode(null);
  }, [bets]);

  useEffect(() => {
    const numericStake = parseFloat(stake) || 0;
    setPotentialReturn(totalOdds * numericStake);
  }, [totalOdds, stake]);

  const handleBookBet = () => {
    if (bets.length === 0) return;
    
    setIsBooking(true);
    
    // Simulate API delay for booking
    setTimeout(() => {
      // Generate a random mock booking code (e.g., BC-7A29F)
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = 'BC-';
      for (let i = 0; i < 5; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      setBookingCode(code);
      setIsBooking(false);
    }, 1500);
  };

  const copyToClipboard = () => {
    if (bookingCode) {
      navigator.clipboard.writeText(bookingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStakeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Allow numbers and empty string only
    const val = e.target.value;
    if (val === '' || /^\d*\.?\d*$/.test(val)) {
      setStake(val);
    }
  };

  if (bets.length === 0 && !isOpen) {
    return null;
  }

  return (
    <div 
      className={`fixed bottom-0 right-0 md:right-8 z-40 w-full md:w-96 transition-all duration-300 transform ${
        isOpen ? 'translate-y-0' : 'translate-y-[calc(100%-3.5rem)]'
      }`}
    >
      <div className="bg-slate-900 border border-slate-700 rounded-t-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header / Toggle */}
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white p-3 flex justify-between items-center w-full transition-colors cursor-pointer border-b border-emerald-500"
        >
          <div className="flex items-center gap-2 font-bold">
            <Receipt className="w-5 h-5" />
            <span>Bet Slip</span>
            <span className="bg-emerald-800 text-xs px-2 py-0.5 rounded-full ml-1">
              {bets.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
          </div>
        </button>

        {/* Content */}
        <div className="p-4 flex-1 overflow-y-auto bg-slate-900 custom-scrollbar">
          {bets.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <p className="text-sm">Your slip is empty.</p>
              <p className="text-xs mt-1">Select picks to calculate returns.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {bets.map((bet, idx) => {
                const match = matches.find(m => m.id === bet.matchId);
                return (
                  <div key={idx} className="bg-slate-800 rounded-lg p-3 border border-slate-700 relative group">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onRemove(bet); }}
                      className="absolute top-2 right-2 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    
                    <div className="pr-6">
                      <p className="text-xs text-slate-400 mb-0.5 truncate">
                        {match ? `${match.homeTeam} vs ${match.awayTeam}` : 'Unknown Match'}
                      </p>
                      <div className="flex justify-between items-center">
                        <span className="text-emerald-400 font-bold text-sm">{bet.selection}</span>
                        <span className="bg-slate-900 px-2 py-1 rounded text-xs font-mono text-slate-300">
                          {bet.estimatedOdds.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider">{bet.betType}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer / Calculations */}
        {bets.length > 0 && (
          <div className="bg-slate-800 p-4 border-t border-slate-700 space-y-4">
            
            {/* Stake Input */}
            <div className="flex items-center gap-2">
               <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-slate-500 font-bold">₦</span>
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={stake}
                    onChange={handleStakeChange}
                    className="bg-slate-900 text-white text-sm rounded-lg block w-full pl-8 p-2.5 border border-slate-700 focus:border-emerald-500 outline-none"
                    placeholder="Stake"
                  />
               </div>
               <div className="text-right">
                  <p className="text-xs text-slate-400">Total Odds</p>
                  <p className="text-lg font-bold text-emerald-400 font-mono">{totalOdds.toFixed(2)}</p>
               </div>
            </div>

            {/* Potential Return */}
            <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-3 flex justify-between items-center">
              <div className="flex items-center gap-2 text-emerald-400">
                <Calculator className="w-4 h-4" />
                <span className="text-sm font-medium">Potential Return</span>
              </div>
              <span className="text-xl font-bold text-white font-mono">
                ₦{potentialReturn.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            
            {/* Booking Section */}
            {!bookingCode ? (
              <button 
                onClick={handleBookBet}
                disabled={isBooking}
                className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors text-sm shadow-lg shadow-emerald-900/50 flex items-center justify-center gap-2"
              >
                {isBooking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Booking...
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    Book & Share Code
                  </>
                )}
              </button>
            ) : (
              <div className="bg-slate-900 rounded-lg border border-emerald-500/50 p-3 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-slate-400 uppercase font-bold">Booking Code</span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">Simulated</span>
                </div>
                
                <div className="flex gap-2 mb-3">
                  <div className="flex-1 bg-slate-800 border border-slate-700 rounded-md flex items-center justify-between px-3 py-2">
                    <span className="font-mono text-lg font-bold text-white tracking-wider">{bookingCode}</span>
                    <button 
                      onClick={copyToClipboard}
                      className="text-slate-400 hover:text-white transition-colors"
                    >
                      {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <a 
                  href="https://www.sportybet.com/ng/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block w-full text-center bg-red-600 hover:bg-red-700 text-white text-sm font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  Place on SportyBet
                </a>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
};

export default BetSlip;