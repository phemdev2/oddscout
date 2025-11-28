
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { MatchData, ScoutReport, BetType } from '../types';

// Helper to create the AI instance
const getAIClient = () => {
  let apiKey: string | undefined;
  try {
    if (typeof process !== 'undefined' && process.env) {
        apiKey = process.env.API_KEY;
    }
  } catch (e) {
    console.warn("Env not supported");
  }

  if (!apiKey) {
    throw new Error("API Key is missing. Please provide a valid API key.");
  }
  return new GoogleGenAI({ apiKey });
};

export const analyzeMatchesWithGemini = async (matches: MatchData[]): Promise<ScoutReport> => {
  const ai = getAIClient();
  const now = new Date().toISOString();

  // Define the Schema for structured JSON output
  const predictionSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      matchId: { type: Type.STRING, description: "The ID of the match being analyzed" },
      betType: { type: Type.STRING, description: "One of: Quick Pick, Sure Bet, Value Underdog, Acca Leg, Early Bird, Live Underdog" },
      selection: { type: Type.STRING, description: "The specific bet (e.g., 'Home Win', 'Over 1.5 Goals', '1X', 'Away Win')" },
      confidenceScore: { type: Type.NUMBER, description: "Confidence level from 0 to 100" },
      reasoning: { type: Type.STRING, description: "Professional justification." },
      estimatedOdds: { type: Type.NUMBER, description: "The decimal odds associated with this specific selection." },
      riskLevel: { type: Type.STRING, enum: ["Low", "Medium", "High"], description: "Risk assessment of the bet." },
      volatility: { type: Type.STRING, enum: ["Stable", "Volatile", "Chaos"], description: "How unpredictable the match outcome is." },
      valueRating: { type: Type.NUMBER, description: "1-10 rating of how good the value is relative to the risk." },
      correctScorePrediction: { type: Type.STRING, description: "A specific scoreline prediction (e.g. '2-1', '1-1')." },
      proTip: { type: Type.STRING, description: "A very short, advanced insight for pro bettors (e.g. 'High corner count expected')." }
    },
    required: ["matchId", "betType", "selection", "confidenceScore", "reasoning", "estimatedOdds", "riskLevel", "volatility", "valueRating", "correctScorePrediction", "proTip"]
  };

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      quickPick3: {
        type: Type.ARRAY,
        items: predictionSchema,
        description: "Strictly select exactly 3 best bets for matches starting in the next 3 hours. These are the 'Hot' picks."
      },
      sureBets: {
        type: Type.ARRAY,
        items: predictionSchema,
        description: "List of the safest bets (max 3-5) for matches happening TODAY. Focus on strong favorites."
      },
      valueBets: {
        type: Type.ARRAY,
        items: predictionSchema,
        description: "List of value bets for matches happening TODAY."
      },
      tenOddsAccumulator: {
        type: Type.ARRAY,
        items: predictionSchema,
        description: "A specific list of 4-7 very safe bets (Over 1.5 Goals, 1X, Home Win) that combined approximate 10.0 total odds."
      },
      nextDayBets: {
        type: Type.ARRAY,
        items: predictionSchema,
        description: "List of 3-5 best picks for matches scheduled for TOMORROW. Identify early value."
      },
      liveUnderdogs: {
        type: Type.ARRAY,
        items: predictionSchema,
        description: "Identify 1-3 matches where the Underdog (Odds > 2.8) has a high chance of winning or drawing right now."
      },
      marketAnalysis: {
        type: Type.STRING,
        description: "A concise professional summary."
      }
    },
    required: ["quickPick3", "sureBets", "valueBets", "tenOddsAccumulator", "nextDayBets", "liveUnderdogs", "marketAnalysis"]
  };

  const prompt = `
    Act as a professional senior sports betting analyst for the Nigerian market. 
    I will provide a JSON list of upcoming football matches (Real Data).
    Current Time for reference: ${now}
    
    Your Task is to create six distinct categories of predictions.
    
    For EVERY prediction, you must calculate:
    - **Risk Level**: Low, Medium, or High.
    - **Volatility**: Is the match Stable, Volatile (unpredictable form), or Chaos (derby/rivalry)?
    - **Value Rating**: 1-10 (10 being incredible value, 1 being poor value).
    - **Correct Score**: A precise prediction of the final score.
    - **Pro Tip**: An advanced data point (e.g., "Home team concedes late goals").

    Categories:

    1. **Quick Pick 3 (HOT)**:
       - Select exactly 3 matches starting in the next 3 hours.
       - These should be your highest confidence picks for immediate action.
       - Mix of safety and value.

    2. **Sure Bets (Bankers) - TODAY**: 
       - Identify dominant home teams or mismatches starting within the next 12 hours. 
       - Odds range: 1.20 - 1.50.

    3. **Value Bets - TODAY**: 
       - Find market mistakes, value underdogs, or high-odds double chances for today's games.

    4. **10 Odds Safe Accumulator (Ticket)**:
       - Construct a "Safe Ticket" by selecting 4 to 7 matches (can be today or tomorrow if super safe).
       - Focus on LOW RISK markets: "Over 1.5 Goals", "Double Chance (1X)", or "Draw No Bet".
       - The Combined Total Odds of these selections should be approximately 8.0 to 12.0.
       - Do not pick risky bets for this section. Stability is key.

    5. **Next Day Selection (Early Bird)**:
       - Identify the best picks for matches scheduled for TOMORROW (Day after today).
       - Look for early odds value before the market adjusts.
       
    6. **Live Underdog / Upset Alert**:
       - Identify specific matches starting VERY SOON (or currently live if start time passed) where the Underdog (Odds > 2.80) has a genuine chance to win.
       - Look for: Favorites with poor form (LLLD), Derbies, or Underdogs playing at home with good form.
       - Bet Type: "Live Underdog"
       - Selection: "Home Win" or "Away Win" (The Underdog team name) or "Double Chance 1X".

    Input Data:
    ${JSON.stringify(matches, null, 2)}
    
    Return strictly structured JSON matching the schema provided.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.3, 
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    return JSON.parse(text) as ScoutReport;
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    throw error;
  }
};
