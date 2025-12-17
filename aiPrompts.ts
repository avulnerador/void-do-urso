import { Type, Schema } from "@google/genai";
// @ts-ignore
import JSON5 from "json5";

// --- SCHEMA 1: CREATIVE GENERATION (Simple) ---
export const generationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    analysis: { type: Type.STRING },
    stats: {
      type: Type.OBJECT,
      properties: {
        hp: { type: Type.NUMBER },
        stress: { type: Type.NUMBER },
        difficulty: { type: Type.NUMBER },
        attackBonus: { type: Type.NUMBER },
        damageThresholdMajor: { type: Type.NUMBER },
        damageThresholdSevere: { type: Type.NUMBER }
      },
      required: ["hp", "stress", "difficulty", "attackBonus", "damageThresholdMajor", "damageThresholdSevere"]
    },
    // We keep attack/abilities simple here, just text and basic info
    attack: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        range: { type: Type.STRING },
        damageFormula: { type: Type.STRING }, // e.g. "2d6+2"
        description: { type: Type.STRING },
        damageType: { type: Type.STRING }
      }
    },
    abilities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING }, // Text containing rules
          actionType: { type: Type.STRING }, // action, reaction
          fearCost: { type: Type.NUMBER }
        }
      }
    }
  },
  required: ["name", "description", "analysis", "stats", "attack", "abilities"]
};

// --- SCHEMA 2: TECHNICAL AUTOMATION (Complex) ---
export const automationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    // We only need the items array fully detailed
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          type: { type: Type.STRING, enum: ["feature", "weapon"] },
          img: { type: Type.STRING },
          system: {
            type: Type.OBJECT,
            properties: {
              description: { type: Type.STRING },
              actions: {
                type: Type.OBJECT,
                description: "Map of action IDs to Action Data"
              }
            }
          },
          effects: {
            type: Type.ARRAY,
            description: "Active Effects for buffs/debuffs",
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                icon: { type: Type.STRING },
                changes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      key: { type: Type.STRING },
                      value: { type: Type.STRING },
                      mode: { type: Type.NUMBER } // 2=Add, 5=Override
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
};

// ... (Keep existing helper functions like balanceBraces and parseAiJson) ...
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

export const getGenerationPrompt = (
    name: string, 
    tier: string, 
    environment: string, 
    role: string, 
    description: string
) => `
    You are an expert Daggerheart Game Designer.
    
    **TASK 1: CONCEPT & STATS**
    Generate a monster concept. Do NOT worry about Foundry technical JSON yet. Focus on the stats and text.

    **INPUTS:**
    - Name: ${name || "Random"}
    - Tier: ${tier} (Follow Tier Tables strictly)
    - Role: ${role}
    - Concept: ${description}

    **RULES:**
    1. Follow Daggerheart Tier stats for HP, Difficulty, and Damage.
    2. Write descriptions in **Portuguese**.
    3. Include numbers in descriptions (e.g. "Causa 2d6 de dano").
`;

export const getAutomationPrompt = (monsterDataJson: string) => `
    You are a **Foundry VTT Data Engineer** for the Daggerheart system.
    
    **TASK 2: TECHNICAL AUTOMATION**
    Take the Monster Data below and convert its 'attack' and 'abilities' into valid FOUNDRY VTT ITEMS JSON.
    
    **MONSTER DATA:**
    ${monsterDataJson}

    **STRICT TECHNICAL RULES:**
    
    1. **Consistency:** READ the description. 
       - If description says "2d6 damage", the data MUST be "2d6".
       - If description says "Range Far", data MUST be "far".
    
    2. **Active Effects (Automation):**
       - If an ability gives a bonus/penalty (e.g. "-1 to rolls", "+2 armor"), create an \`effects\` array.
       - Use keys: 
         - \`system.bonuses.roll.all\` (for -1 to rolls)
         - \`system.bonuses.armor.value\` (for armor)
         - \`system.bonuses.attack.value\` (for attack bonus)
       - Mode: 2 (Add).

    3. **Action Structure:**
       - Every item must have \`system.actions\`.
       - \`actions\` is an Object map (use random IDs like "act1", "act2").
       - Inside action:
         - \`type\`: "attack" (if it deals damage) OR "action" (utility).
         - \`damage.parts\`: [{ "value": "2d6", "type": "physical" }] (ONLY if description implies damage).
         - \`systemPath\`: "actions"
         - \`originItem\`: { "type": "itemCollection" }

    4. **Output:** Return a JSON with an \`items\` array containing all abilities and the main attack (as an item).
`;

export const getAnalysisPrompt = (jsonString: string) => `
    Aja como um especialista em Daggerheart.
    Analise o seguinte JSON de monstro e escreva uma "Análise Tática e Motivação" completa em Português (Brasil).
    JSON: ${jsonString}
`;

export const getTranslationPrompt = (jsonString: string) => `
    Translate the following Monster Data JSON to Portuguese (Brazil).
    Input JSON: ${jsonString}
`;