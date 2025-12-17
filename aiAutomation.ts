import { Type, Schema } from "@google/genai";
import { DAGGERHEART_RULES } from "./aiRules";

export const automationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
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
              // Changed from 'actions' object to 'actionsList' array to satisfy strict Schema validation
              actionsList: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["attack", "action"] },
                    damageFormula: { type: Type.STRING },
                    damageType: { type: Type.STRING },
                    fearCost: { type: Type.NUMBER },
                    stressCost: { type: Type.NUMBER } // Added Stress Cost
                  },
                  required: ["name", "type"]
                }
              }
            },
            required: ["description"]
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
                      mode: { type: Type.NUMBER }
                    },
                    required: ["key", "value", "mode"]
                  }
                }
              },
              required: ["label", "changes"]
            }
          }
        },
        required: ["name", "type", "system"]
      }
    }
  },
  required: ["items"]
};

export const getAutomationPrompt = (monsterDataJson: string) => `
    You are a **Foundry VTT Data Engineer** for the Daggerheart system.
    
    **TASK 2: TECHNICAL AUTOMATION**
    Take the Monster Data below and convert its 'attack' and 'abilities' into valid FOUNDRY VTT ITEMS JSON.
    
    **CONTEXT (RULES FOR REFERENCE):**
    ${DAGGERHEART_RULES}

    **MONSTER DATA:**
    ${monsterDataJson}

    **STRICT TECHNICAL RULES:**
    
    1. **NO HALLUCINATIONS (Damage):**
       - **CRITICAL**: If an ability is Utility/Passive or deals FIXED damage (e.g. "1 damage"), leave \`damageFormula\` BLANK ("").
       - **DO NOT** default to "1d6". If there is no dice to roll, there is no formula.
       - If description says "1d8+3", the \`damageFormula\` MUST be "1d8+3".
       - **STRICT FOR FORMULAS**: \`damageFormula\` MUST BE PLAIN TEXT (e.g., "2d6+4"). **DO NOT** include HTML tags like <strong> or <b>. 

    2. **DAMAGE SCALING (IMPORTANT):**
       - Check the monster's Tier in the input JSON.
       - If a damage ability seems too weak for the Tier (e.g. Tier 4 dealing 1d6), **UPGRADE IT** to match the Rules Table (e.g. upgrade to 4d8 or 4d12).
       - Ensure the \`damageFormula\` reflects this upgrade.

    3. **COSTS (Fear vs Stress):**
       - Look closely at the Creative Data.
       - If \`costType\` is "fear", set \`fearCost\` to the amount.
       - If \`costType\` is "stress", set \`stressCost\` to the amount.
       - If \`costType\` is "none", set both to 0 or null.

    4. **Action Structure:**
       - **CRITICAL:** Return \`system.actionsList\` as an ARRAY of action objects.
       - Inside each action object:
         - \`type\`: "attack" (if it deals damage) OR "action" (utility).
         - \`damageFormula\`: Exact string from text (e.g. "2d6"). If none, use empty string.
         - \`damageType\`: **STRICT RULE**: Use ONLY **"physical"** or **"magical"**. 
         - \`fearCost\`: number (optional).
         - \`stressCost\`: number (optional).

    5. **Output:** Return a JSON with an \`items\` array containing all abilities and the main attack (as an item).
`;