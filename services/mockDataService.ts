
import { GoogleGenAI } from "@google/genai";
import { MatchData, SportType } from '../types';

export const fetchUpcomingMatches = async (): Promise<{ matches: MatchData[], sources: {title: string, uri: string}[] }> => {
  // Initialize inside function to prevent crash on load if key is missing
  // Safely access process.env
  let apiKey: string | undefined;
  try {
    if (typeof process !== 'undefined' && process.env) {
        apiKey = process.env.API_KEY;
    }
  } catch (e) {
    console.warn("Env not supported");
  }

  if (!apiKey) {
      throw new Error("API Key is missing. Please check your environment variables.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  // Prompt to scout for real matches
  const prompt = `
    Act as a Sports Data Scout for the Nigerian betting market. 
    
    Task 1: Find professional football (soccer) matches scheduled to start URGENTLY, specifically within the next 3 hours from now (${now.toISOString()}). Prioritize major leagues if available, but include reliable lower divisions if big leagues aren't playing immediately.
    
    Task 2: Find 5 standout/high-profile football matches scheduled for TOMORROW (${tomorrow.toISOString().split('T')[0]}).

    I need you to browse the web and find:
    1. Match Fixtures (Home Team vs Away Team).
    2. The specific League.
    3. Start Time (Strictly ISO 8601 format, e.g., "2024-05-20T14:00:00Z").
    4. Current Betting Odds (Home Win, Draw, Away Win).
    5. Brief Stats: Current League Position and Last 5 Matches Form.
    6. **Logos**: Try to find a valid HTTPS image URL for the team logos (PNG/SVG). If you cannot find a specific URL, leave it empty. Do not use placeholder links that might break.

    Return the data strictly as a JSON array of objects. Do not use markdown formatting. The structure must be:
    [
      {
        "id": "string",
        "sport": "Soccer",
        "league": "string",
        "homeTeam": "string",
        "awayTeam": "string",
        "homeLogo": "https_url_string_or_null",
        "awayLogo": "https_url_string_or_null",
        "startTime": "ISO 8601 String",
        "odds": { "homeWin": number, "draw": number, "awayWin": number },
        "stats": {
          "homeForm": "string",
          "awayForm": "string",
          "homeLeaguePosition": number,
          "awayLeaguePosition": number
        }
      }
    ]
    
    If no matches are found in the next 3 hours, strictly look for the soonest available matches in the next 6 hours.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // Note: responseMimeType cannot be used with googleSearch tools
        temperature: 0.1,
      },
    });

    // Extract text and attempt to parse JSON
    let jsonString = response.text || "[]";
    // Remove Markdown code blocks if present
    jsonString = jsonString.replace(/```json/g, '').replace(/```/g, '').trim();
    
    let matches: MatchData[] = [];
    try {
      matches = JSON.parse(jsonString);
      
      // Sanity check and clean up
      matches = matches.map((m, idx) => ({
        ...m,
        id: m.id || `match-${idx}-${Date.now()}`,
        sport: m.sport || SportType.SOCCER,
        homeLogo: m.homeLogo || undefined,
        awayLogo: m.awayLogo || undefined,
        // Ensure startTime is valid
        startTime: !isNaN(new Date(m.startTime).getTime()) ? m.startTime : new Date(Date.now() + 3600000).toISOString(),
        stats: {
          homeForm: m.stats?.homeForm || 'N/A',
          awayForm: m.stats?.awayForm || 'N/A',
          homeLeaguePosition: m.stats?.homeLeaguePosition || 0,
          awayLeaguePosition: m.stats?.awayLeaguePosition || 0
        },
        odds: {
          homeWin: m.odds?.homeWin || 1.0,
          draw: m.odds?.draw || 1.0,
          awayWin: m.odds?.awayWin || 1.0
        }
      }));
    } catch (e) {
      console.warn("Failed to parse scouting JSON directly. Raw text:", jsonString);
      matches = [];
    }

    // Extract Grounding Metadata (Sources)
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => {
        if (chunk.web) {
          return { title: chunk.web.title, uri: chunk.web.uri };
        }
        return null;
      })
      .filter((source: any) => source !== null) || [];

    const uniqueSources = Array.from(new Set(sources.map(s => s.uri)))
        .map(uri => sources.find(s => s.uri === uri)!);

    return { matches, sources: uniqueSources };

  } catch (error) {
    console.error("Scouting Service Error:", error);
    throw new Error("Failed to scout matches. Please try again.");
  }
};
