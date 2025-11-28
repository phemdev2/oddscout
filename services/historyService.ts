import { ScoutReport, MatchData, HistoryRecord, BetOutcome } from '../types';
import { db } from './firebase';
import { collection, addDoc, query, where, getDocs, orderBy, deleteDoc } from 'firebase/firestore';

const LOCAL_STORAGE_KEY = 'betscout_history_v1';

// Helper to generate a random outcome based on odds/probability for simulation
const simulateOutcome = (odds: number): BetOutcome => {
  const probability = (1 / odds) + 0.05; 
  return Math.random() < probability ? BetOutcome.WON : BetOutcome.LOST;
};

// Save Session: Supports both Firestore (if userId provided) and LocalStorage
export const saveScoutSessionToHistory = async (report: ScoutReport, matches: MatchData[], userId?: string) => {
  const timestamp = new Date().toISOString();
  const recordsToSave: HistoryRecord[] = [];

  const processList = (list: any[], source: string) => {
    if (!list) return;
    list.forEach(prediction => {
      const match = matches.find(m => m.id === prediction.matchId);
      if (!match) return;

      recordsToSave.push({
        id: Math.random().toString(36).substr(2, 9), // Temp ID, Firestore will generate real one
        timestamp,
        matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
        league: match.league,
        selection: prediction.selection,
        odds: prediction.estimatedOdds,
        betType: prediction.betType || source,
        stake: 1000,
        outcome: BetOutcome.PENDING,
        profit: 0
      });
    });
  };

  processList(report.quickPick3, 'Quick Pick');
  processList(report.sureBets, 'Sure Bet');
  processList(report.valueBets, 'Value Bet');
  processList(report.tenOddsAccumulator, 'Acca Leg');
  processList(report.nextDayBets, 'Next Day');
  processList(report.liveUnderdogs, 'Live Underdog');

  // STRATEGY: Duplicate check logic varies by storage type
  if (userId) {
    // Cloud Save
    const historyRef = collection(db, 'users', userId, 'history');
    
    // Using Promise.all for parallel writes
    await Promise.all(recordsToSave.map(record => addDoc(historyRef, record)));
    
  } else {
    // Local Save (Legacy)
    const existingHistoryJSON = localStorage.getItem(LOCAL_STORAGE_KEY);
    const history: HistoryRecord[] = existingHistoryJSON ? JSON.parse(existingHistoryJSON) : [];
    
    const uniqueRecords = recordsToSave.filter(newRecord => {
        const duplicate = history.find(h => 
            h.matchLabel === newRecord.matchLabel && 
            h.selection === newRecord.selection &&
            new Date(h.timestamp).getTime() > Date.now() - (12 * 60 * 60 * 1000)
        );
        return !duplicate;
    });

    const updatedHistory = [...uniqueRecords, ...history];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedHistory));
  }
};

export const getHistory = async (userId?: string): Promise<HistoryRecord[]> => {
  let history: HistoryRecord[] = [];

  if (userId) {
    // Fetch from Firestore
    try {
        const historyRef = collection(db, 'users', userId, 'history');
        const q = query(historyRef, orderBy('timestamp', 'desc'));
        const querySnapshot = await getDocs(q);
        history = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as HistoryRecord));
    } catch (e) {
        console.error("Error fetching cloud history:", e);
        return [];
    }
  } else {
    // Fetch from LocalStorage
    const json = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (json) history = JSON.parse(json);
  }

  // SIMULATION LOGIC (Applied to both for demo purposes)
  let hasChanges = false;
  const now = Date.now();
  
  // Note: We are simulating updates locally in memory. 
  // In a real app with Firebase, you'd use Cloud Functions to update outcomes in the DB.
  const updatedHistory = history.map(record => {
    if (record.outcome === BetOutcome.PENDING) {
      const recordTime = new Date(record.timestamp).getTime();
      if (now - recordTime > 30 * 1000) {
        const outcome = simulateOutcome(record.odds);
        const profit = outcome === BetOutcome.WON 
          ? (record.stake * record.odds) - record.stake 
          : -record.stake;
        
        hasChanges = true;
        return { ...record, outcome, profit };
      }
    }
    return record;
  });

  // If local, save back. If cloud, we skip saving back simulation results 
  // because that requires updateDoc calls which we'll skip for this concise demo.
  if (hasChanges && !userId) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedHistory));
  }

  return updatedHistory;
};

export const clearHistory = async (userId?: string) => {
  if (userId) {
    const historyRef = collection(db, 'users', userId, 'history');
    const q = query(historyRef);
    const snapshot = await getDocs(q);
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
  } else {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
};

export const getHistoryStats = (history: HistoryRecord[]) => {
  const finishedBets = history.filter(h => h.outcome !== BetOutcome.PENDING);
  const totalBets = finishedBets.length;
  const wins = finishedBets.filter(h => h.outcome === BetOutcome.WON).length;
  const losses = finishedBets.filter(h => h.outcome === BetOutcome.LOST).length;
  
  const winRate = totalBets > 0 ? (wins / totalBets) * 100 : 0;
  const netProfit = finishedBets.reduce((acc, curr) => acc + curr.profit, 0);
  
  const totalInvestment = totalBets * 1000;
  const roi = totalInvestment > 0 ? (netProfit / totalInvestment) * 100 : 0;

  return { totalBets, wins, losses, winRate, netProfit, roi };
};