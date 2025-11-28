
export enum SportType {
  SOCCER = 'Soccer',
  BASKETBALL = 'Basketball',
  TENNIS = 'Tennis'
}

export interface Odds {
  homeWin: number;
  draw?: number;
  awayWin: number;
}

export interface MatchStats {
  homeForm: string; // e.g., "W-W-L-D-W"
  awayForm: string;
  homeLeaguePosition: number;
  awayLeaguePosition: number;
  injuries?: string[];
}

export interface MatchData {
  id: string;
  sport: SportType;
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  startTime: string; // ISO String
  odds: Odds;
  stats: MatchStats;
}

export enum BetType {
  SURE_BET = 'Sure Bet',
  VALUE_UNDERDOG = 'Value Underdog',
  HANDICAP = 'Handicap +3',
  DOUBLE_CHANCE = 'Double Chance',
  ACCUMULATOR_LEG = 'Acca Leg',
  EARLY_BIRD = 'Early Bird',
  QUICK_PICK = 'Quick Pick',
  LIVE_UNDERDOG = 'Live Underdog'
}

export enum RiskLevel {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export interface Prediction {
  matchId: string;
  betType: BetType;
  selection: string; // e.g., "Home Win", "Away +3"
  confidenceScore: number; // 0-100
  reasoning: string;
  estimatedOdds: number;
  riskLevel: RiskLevel;
  volatility: 'Stable' | 'Volatile' | 'Chaos';
  valueRating: number; // 1-10 scale of how good the value is
  correctScorePrediction?: string; // New Pro Field
  proTip?: string; // New Pro Field
}

export interface ScoutReport {
  quickPick3: Prediction[];
  sureBets: Prediction[];
  valueBets: Prediction[];
  tenOddsAccumulator: Prediction[];
  nextDayBets: Prediction[];
  liveUnderdogs: Prediction[];
  marketAnalysis: string;
}

export enum BetOutcome {
  PENDING = 'Pending',
  WON = 'Won',
  LOST = 'Lost'
}

export interface HistoryRecord {
  id: string;
  timestamp: string;
  matchLabel: string; // "Arsenal vs Chelsea"
  league: string;
  selection: string;
  odds: number;
  betType: BetType | string;
  stake: number; // Simulated stake
  outcome: BetOutcome;
  profit: number; // Profit or Loss amount
}
