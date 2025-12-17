
import { Type, Schema } from "@google/genai";
import { DAGGERHEART_RULES } from "./aiRules";

export const generationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    type: { type: Type.STRING, enum: ["minion", "standard", "elite", "leader", "solo"] },
    description: { type: Type.STRING },
    motivesAndTactics: { type: Type.STRING },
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
    experiences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          modifier: { type: Type.NUMBER },
          description: { type: Type.STRING }
        },
        required: ["name", "modifier", "description"]
      }
    },
    attack: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        range: { type: Type.STRING },
        damageFormula: { type: Type.STRING }, 
        description: { type: Type.STRING }, // Visual description of the attack
        damageType: { type: Type.STRING }
      },
      required: ["name", "range", "damageFormula", "description", "damageType"]
    },
    abilities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          actionType: { type: Type.STRING },
          costType: { type: Type.STRING, enum: ["fear", "stress", "none"] },
          costAmount: { type: Type.NUMBER }
        }
      }
    }
  },
  required: ["name", "type", "description", "motivesAndTactics", "analysis", "stats", "experiences", "attack", "abilities"]
};

export const getGenerationPrompt = (
    name: string, 
    tier: string, 
    environment: string, 
    role: string, 
    description: string,
    language: string
) => `
    Act as a Daggerheart (Version 1.5) Game Design expert.

    **TASK:** Generate a balanced Adversary Sheet for Type: **${role.toUpperCase()}** at **${tier.toUpperCase()}**.

    **INPUTS:**
    - Name: ${name || "Random"}
    - Tier: ${tier}
    - Concept: ${description} (${environment})
    - **OUTPUT LANGUAGE:** ${language} (MUST WRITE ALL DESCRIPTIONS, NAMES, AND TEXT IN THIS LANGUAGE)

    ------------------------------------------------------------------
    ${DAGGERHEART_RULES}
    ------------------------------------------------------------------

    **CRITICAL INSTRUCTIONS:**
    1. **Consult Tier Table:** If Tier 4, main attack **MUST** deal between 4d8+10 and 4d12+15. Do not generate weak attacks for high tiers.
    2. **Consult HP Table:** Adjust base HP according to Role.
    3. **Motives & Tactics:** Use ONLY 4 to 8 keywords in ${language}. (e.g., "Territorial, Aggressive, Protects Young").

    **STRUCTURE:**
    - **Main Attack:** Include visual description and correct damage formula in 'attack' object.
    - **Abilities:** Create abilities matching the Tier. Damage abilities must scale.
    - **Costs:** Powerful abilities must cost Fear or Stress.

    **TACTICAL ANALYSIS (MARKDOWN):**
    Write EXACTLY 4 short sections (using ## Headers) in ${language}.
    Headers MUST be in ${language} (e.g. if Portuguese, use '## Comportamento', NOT '## Behavior').
    
    ## ${language === 'pt-BR' ? 'Comportamento' : language === 'es-ES' ? 'Comportamiento' : 'Behavior'}
    (Describe stance and initial move)
    
    ## ${language === 'pt-BR' ? 'Sinergia' : language === 'es-ES' ? 'Sinergia' : 'Synergy'}
    (How it works with others)
    
    ## ${language === 'pt-BR' ? 'Fraqueza' : language === 'es-ES' ? 'Debilidad' : 'Weakness'}
    (What counters it?)

    ## ${language === 'pt-BR' ? 'Dica do Mestre' : language === 'es-ES' ? 'Consejo del GM' : 'GM Tips'}
    (GM Advice)

    **Output:** Return filled JSON strictly following the Schema and Rules Tables provided.
`;
