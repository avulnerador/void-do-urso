// @ts-ignore
import JSON5 from "json5";
import { GoogleGenAI } from "@google/genai";

/**
 * Validates the API Key by making a minimal request.
 */
export async function validateGoogleApiKey(apiKey: string): Promise<boolean> {
    try {
        const ai = new GoogleGenAI({ apiKey });
        // Minimal token request to check auth
        await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ parts: [{ text: "Hi" }] }],
            config: { maxOutputTokens: 1 }
        });
        return true;
    } catch (e) {
        console.error("API Validation Failed:", e);
        return false;
    }
}

/**
 * Wraps an API call with exponential backoff retry logic.
 * Handles 429 (Too Many Requests) and 503 (Service Unavailable).
 */
export async function callAiWithRetry<T>(
    apiCall: () => Promise<T>,
    retries = 5,
    delay = 4000
): Promise<T> {
    try {
        return await apiCall();
    } catch (error: any) {
        // Attempt to detect rate limit or server errors from various library error shapes
        let status = error.status || error.response?.status || error.code;
        let msg = error.message || "";

        // Handle specific JSON error structure from Google API raw responses
        if (error.error) {
            status = error.error.code || status;
            msg = error.error.message || msg;
        }
        
        const isRateLimit = status === 429 || status === "RESOURCE_EXHAUSTED" || msg.includes("429") || msg.includes("quota") || msg.includes("exceeded");
        const isServerOverload = status === 503 || status === 500 || status === 504;
        
        if (retries > 0 && (isRateLimit || isServerOverload)) {
            console.warn(`API Busy/Rate Limited (Status: ${status}). Retrying in ${delay}ms... (${retries} attempts left)`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return callAiWithRetry(apiCall, retries - 1, delay * 2); // Exponential backoff (4s -> 8s -> 16s -> 32s -> 64s)
        }
        
        // Attach the parsed message to the error so the UI sees the real reason
        if (msg) error.message = msg;
        throw error;
    }
}

// Robust Helper to auto-close truncated JSON using a Stack
const balanceBraces = (jsonString: string): string => {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let i = 0; i < jsonString.length; i++) {
    const char = jsonString[i];
    
    if (inString) {
      if (char === '\\' && !escaped) {
        escaped = true;
      } else if (char === '"' && !escaped) {
        inString = false;
      } else {
        escaped = false;
      }
    } else {
      if (char === '"') {
        inString = true;
      } else if (char === '{') {
        stack.push('}');
      } else if (char === '[') {
        stack.push(']');
      } else if (char === '}') {
        if (stack.length > 0 && stack[stack.length - 1] === '}') {
            stack.pop();
        }
      } else if (char === ']') {
        if (stack.length > 0 && stack[stack.length - 1] === ']') {
            stack.pop();
        }
      }
    }
  }

  let fixedString = jsonString;
  
  if (inString) {
      fixedString += '"';
  }

  const trimmed = fixedString.trimEnd();
  
  if (trimmed.endsWith(':')) {
      fixedString += ' null';
  }
  
  while (stack.length > 0) {
      const closer = stack.pop();
      fixedString += closer;
  }

  return fixedString;
};

export const parseAiJson = (text: string) => {
    let cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    
    if (firstBrace !== -1) {
        if (lastBrace > firstBrace) {
             const candidate = cleaned.substring(firstBrace, lastBrace + 1);
             try {
                 return JSON5.parse(candidate);
             } catch(e) {
                 cleaned = cleaned.substring(firstBrace);
             }
        } else {
            cleaned = cleaned.substring(firstBrace);
        }
    } else {
        throw new Error("No JSON object found in response.");
    }

    const strategies = [
        (str: string) => str,
        (str: string) => balanceBraces(str),
        (str: string) => balanceBraces(str.replace(/([}\]"]|\d|true|false|null)\s+(?=")/g, '$1, ')),
        (str: string) => {
            let fixed = str.trim();
            if (fixed.endsWith('"')) fixed += ': null';
            return balanceBraces(fixed);
        }
    ];

    let lastError = null;
    for (const strategy of strategies) {
        try {
            const candidate = strategy(cleaned);
            return JSON5.parse(candidate);
        } catch (e) {
            lastError = e;
        }
    }
    throw new Error("Falha ao processar a resposta da IA.");
};