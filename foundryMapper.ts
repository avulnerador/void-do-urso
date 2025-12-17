
import { FOUNDRY_ACTOR_TEMPLATE } from "./foundryTemplate";
import { generateId, sanitizeDamageType, sanitizeImageForHtml, parseDaggerheartDamage } from "./utils";

// Helper to validate/fix range values
const sanitizeRange = (val: string): string => {
    const valid = ["veryClose", "melee", "close", "far", "veryFar"];
    if (!val) return "melee";
    if (valid.includes(val)) return val;
    
    const map: Record<string, string> = {
        "ranged": "far", "reach": "veryClose", "short": "close", 
        "long": "veryFar", "medium": "close",
        "muito perto": "veryClose", "corpo a corpo": "melee",
        "perto": "close", "longe": "far", "muito longe": "veryFar", "alcance": "far"
    };
    
    const normalized = val.toLowerCase().trim();
    return map[normalized] || "melee";
};

// Helper to handle Mixed Markdown/HTML from AI
const formatDescription = (raw: string | any): string => {
    if (!raw) return "";
    let text = typeof raw === 'object' ? raw.value : raw;
    
    // Convert Markdown bold/italic to HTML if mixed
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'); // Bold
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>'); // Italic
    
    // Ensure line breaks are preserved if simple text
    if (!text.includes('<p>') && !text.includes('<br>')) {
        text = text.replace(/\n/g, '<br>');
    }
    
    return text;
};

// NEW: Jitter function to add variance to stats
const jitter = (base: number, range: number): number => {
    // Returns a random number between (base - range) and (base + range)
    const variation = Math.floor(Math.random() * (range * 2 + 1)) - range;
    return base + variation;
};

// NEW: Calculate Thresholds EXACTLY based on provided Rules Table (Updated for v1.5)
const calculateSafeThresholds = (tier: number, role: string) => {
    // Role Normalization
    const r = role.toLowerCase();
    
    // Minions imply "No Thresholds" (rule: any damage kills), 
    // but in Foundry mechanics, usually 0 or 1 is used.
    if (r.includes("minion") || r.includes("horda")) {
        return { major: 0, severe: 0 };
    }

    // Exact Values from "Guia de Parametrização v1.5"
    switch (tier) {
        case 1: return { major: 7, severe: 12 };
        case 2: return { major: 10, severe: 20 };
        case 3: return { major: 20, severe: 32 };
        case 4: return { major: 25, severe: 45 }; // Fixed High Tier Scaling
        default: return { major: 7, severe: 12 }; // Fallback to Tier 1
    }
};

// Helper to get safe default HP based on Role if AI fails
// Updated to match "Guia de Parametrização" ranges + Scaling for Tiers
const getSafeHpByRole = (role: string, tier: number): number => {
    const r = role.toLowerCase();
    // Rule: Add +1 to +3 for High Tiers (3 and 4) to maintain challenge
    const tierBonus = tier >= 3 ? (tier - 2) * 2 : 0; 
    
    let baseHp = 4;
    
    if (r.includes("minion")) return 1;
    // Horde: 6-8
    else if (r.includes("horda")) baseHp = 7;
    // Brute: 7-9
    else if (r.includes("brute") || r.includes("brutamonte")) baseHp = 8;
    // Solo: 8-12+ (Scales heavily)
    else if (r.includes("solo") || r.includes("boss")) baseHp = 10 + (tier * 2); // Increased scaling logic
    // Leader: 6-8
    else if (r.includes("leader")) baseHp = 7;
    // Sniper/Support/Standard: 3-5
    else baseHp = 4;

    // Apply strict tier bonus and a small randomization for variety (except minions)
    if (!r.includes("minion")) {
        return jitter(baseHp + tierBonus, 1); // +/- 1 HP variance
    }
    return 1;
};

// Map AI Data to Foundry VTT Actor JSON
export const mapAiToFoundry = (inputData: any, analysisText: string | null = null) => {
  const timestamp = Date.now();
  const result = JSON.parse(JSON.stringify(FOUNDRY_ACTOR_TEMPLATE));

  // -- 1. STATS MAPPING --
  const stats = inputData.stats || {};
  result.name = inputData.name || "Novo Monstro";
  
  if (inputData.type) {
      result.system.type = inputData.type.toLowerCase();
  }

  const tier = inputData.tier ? parseInt(inputData.tier.toString().replace(/\D/g,'')) || 1 : 1;
  result.system.tier = tier;

  const isMinion = result.system.type === "minion";
  
  // -- HP CALCULATION --
  // Use AI value if present, otherwise calculate safe default based on Role table
  if (isMinion) {
      result.system.resources.hitPoints.max = 1;
  } else {
      const aiHp = stats.hp || 0;
      // Use AI HP, but validate against a minimum safe floor for the role to avoid 1HP bosses
      const safeFloor = getSafeHpByRole(result.system.type, tier);
      // Logic: If AI provides HP, check if it's reasonably close to safe floor. 
      // If AI is too low, use safe floor. If AI is good, use AI but apply slight jitter for flavor.
      result.system.resources.hitPoints.max = aiHp > safeFloor ? aiHp : safeFloor;
  }

  // -- THRESHOLD CALCULATION (ENFORCED STRICTLY) --
  // We ignore AI thresholds if they contradict the rulebook table for consistency
  const safeThresholds = calculateSafeThresholds(tier, result.system.type);
  
  if (isMinion) {
      result.system.damageThresholds.major = 0;
      result.system.damageThresholds.severe = 0;
  } else {
      result.system.damageThresholds.major = safeThresholds.major;
      result.system.damageThresholds.severe = safeThresholds.severe;
  }

  // -- STRESS --
  let rawStress = stats.stress;
  if (!rawStress) {
      // Defaults based on "Tabela de PV/PF"
      if (result.system.type === "solo") rawStress = 8;
      else if (result.system.type === "leader") rawStress = 5;
      else if (isMinion) rawStress = 0;
      else rawStress = 3; 
  }
  result.system.resources.stress.max = rawStress;

  // -- DIFFICULTY & ATTACK (VARIATION LOGIC) --
  // Base Tables from Rules
  const tableDiff = [10, 11, 14, 17, 20];
  const tableAtk = [0, 1, 2, 3, 4];
  
  // Determine Base Values (prefer AI, fallback to table)
  let baseDiff = stats.difficulty || tableDiff[tier] || 12;
  let baseAtk = stats.attackBonus !== undefined ? stats.attackBonus : (tableAtk[tier] || 0);

  // Apply Variance (Jitter)
  // Higher Tiers have more variance to represent different types of challenges (High AC vs High HP)
  const diffVariance = tier >= 3 ? 2 : 1; // Tier 4 can go +/- 2 (e.g., 18 to 22)
  const atkVariance = tier >= 3 ? 1 : 0;  // Slight atk variation for bosses
  
  // Enforce Max/Min logic so it doesn't break the game
  result.system.difficulty = Math.max(8, jitter(baseDiff, diffVariance));
  result.system.attack.roll.bonus = jitter(baseAtk, atkVariance);

  // -- 1.5 MOTIVES --
  if (inputData.motivesAndTactics) {
      result.system.motivesAndTactics = inputData.motivesAndTactics;
  }

  // -- 2. MAIN ATTACK MAPPING --
  const atk = inputData.attack || {};
  result.system.attack.name = atk.name || "Ataque";
  result.system.attack.range = sanitizeRange(atk.range);
  
  // Map Description if exists
  if (atk.description) {
      result.system.attack.description = atk.description; 
  }
  
  result.system.attack.roll.type = "attack"; 
  result.system.attack.roll.diceRolling = { 
      dice: "d20", 
      flatMultiplier: 1, 
      multiplier: "flat",
      compare: null,
      treshold: null
  };
  
  const mainDmgFormula = atk.damageFormula || "1d6";
  const mainDmgType = sanitizeDamageType(atk.damageType); 
  
  // DAMAGE VARIATION
  // Parse, apply jitter to bonus, reconstruct
  const parsedDmg = parseDaggerheartDamage(mainDmgFormula);
  if (parsedDmg.multiplier === 'flat' && !parsedDmg.custom?.enabled) {
      // Add variance to the flat bonus (e.g. +10 becomes +8 to +12)
      // Only apply if bonus is significant (>2)
      if (Math.abs(parsedDmg.bonus) > 2) {
          const dmgVariance = tier >= 3 ? 2 : 1;
          parsedDmg.bonus = jitter(parsedDmg.bonus, dmgVariance);
      }
  }

  result.system.attack.damage.parts = [{
      value: parsedDmg, // Used parsed object directly
      type: [mainDmgType] 
  }];

  // -- 3. EXPERIENCES MAPPING --
  if (inputData.experiences && Array.isArray(inputData.experiences)) {
      const expMap: any = {};
      inputData.experiences.forEach((exp: any) => {
         const id = generateId(16);
         expMap[id] = {
             name: exp.name || "Experience",
             value: exp.modifier || 1, 
             description: exp.description || "" 
         };
      });
      result.system.experiences = expMap;
  }

  // -- 4. DESCRIPTION & NOTES --
  if (inputData.description) {
      const descHtml = formatDescription(inputData.description);
      result.system.description = descHtml;
      result.system.biography = { value: descHtml, public: descHtml };
  }

  if (analysisText) {
      // In the mapper, we don't mess with Markdown too much to let React render it clean
      const cleanAnalysis = analysisText.replace(/<br>/g, '\n').replace(/<\/?[^>]+(>|$)/g, "");
      result.system.notes = `<p>${formatDescription(cleanAnalysis)}</p>`;
      
      if (!result.flags) result.flags = {};
      if (!result.flags['daggerheart-generator']) result.flags['daggerheart-generator'] = {};
      result.flags['daggerheart-generator'].analysis = analysisText;
  }

  if (inputData.abilities && Array.isArray(inputData.abilities)) {
      // Filter out duplicate Main Attack from abilities list (Data Level Filter)
      const attackName = result.system.attack.name.trim().toLowerCase();
      const uniqueAbilities = inputData.abilities.filter((abil: any) => {
          return abil.name.trim().toLowerCase() !== attackName;
      });

      result.items = uniqueAbilities.map((abil: any) => {
         // Pass-through if already formatted (e.g. from translation or detailed automation)
         if (abil.system && abil.system.actions) return abil;

         // Manual Mapping for Creative-Only Mode
         const itemId = generateId(); // Generate ID for the ITEM
         const actionId = generateId(16);
         
         const costs = [];
         if (abil.costType === "fear" && abil.costAmount) costs.push({ key: "fear", value: abil.costAmount, itemId: itemId, scalable: false, consumeOnSuccess: false });
         if (abil.costType === "stress" && abil.costAmount) costs.push({ key: "stress", value: abil.costAmount, itemId: itemId, scalable: false, consumeOnSuccess: false });
         if (abil.fearCost) costs.push({ key: "fear", value: abil.fearCost, itemId: itemId, scalable: false, consumeOnSuccess: false }); 

         return {
             _id: itemId,
             name: abil.name,
             type: "feature", 
             img: "icons/svg/item-bag.svg",
             system: {
                 description: formatDescription(abil.description),
                 actions: {
                     [actionId]: {
                         _id: actionId,
                         itemId: itemId, // CRITICAL: Link Action to Parent Item
                         name: abil.name,
                         type: "action", 
                         actionType: "action",   
                         img: "icons/svg/item-bag.svg",
                         damage: { parts: [] },
                         
                         // Add Safe Roll Default
                         roll: {
                              bonus: 0,
                              type: "", // FIX: Was "action", now empty string to avoid DHAttackAction error
                              diceRolling: { dice: "d20", flatMultiplier: 1, multiplier: "flat", compare: null, treshold: null }
                         },
                         
                         cost: costs,
                         systemPath: "actions",
                         originItem: { type: "itemCollection" },
                         baseAction: false
                     }
                 }
             }
         };
      });
  }

  result._stats = {
    systemId: "daggerheart",
    systemVersion: "1.3.2",
    coreVersion: "11.315",
    createdTime: timestamp,
    modifiedTime: timestamp,
    lastModifiedBy: generateId(16)
  };

  // Ensure Token Texture is valid to prevent 404s in npcDock
  if (result.prototypeToken) {
      result.prototypeToken.name = result.name;
      result.prototypeToken.texture = { src: "icons/svg/mystery-man.svg" };
  }

  return result;
};

// Generate HTML Visual Card for the App UI
export const generateHtmlFromFoundry = (json: any): string => {
  const sys = json.system || {};
  const name = json.name || "Sem Nome";
  
  const tier = sys.tier !== undefined ? sys.tier : 1;
  const rawRole = sys.type || "adversary";
  const role = rawRole.charAt(0).toUpperCase() + rawRole.slice(1);
  const roleDisplay = `${role} (${tier}º Patamar)`; // Subtitle style
  
  let description = "";
  if (sys.description) {
      description = formatDescription(sys.description);
  }

  // MOTIVES
  const motives = sys.motivesAndTactics || "";

  // STATS
  const hp = sys.resources?.hitPoints?.max || 0;
  const stress = sys.resources?.stress?.max || 0;
  const difficulty = sys.difficulty || 0;
  const attackBonus = sys.attack?.roll?.bonus || 0;
  const major = sys.damageThresholds?.major || 0;
  const severe = sys.damageThresholds?.severe || 0;

  // Attack Visuals
  const atkName = sys.attack?.name || "Ataque Básico";
  const atkDmgPart = sys.attack?.damage?.parts?.[0]?.value;
  
  let atkDmg = "1d6";
  if (atkDmgPart) {
      if (typeof atkDmgPart === 'object') {
          if (atkDmgPart.custom?.enabled) {
              atkDmg = atkDmgPart.custom.formula;
          } else {
              const count = atkDmgPart.flatMultiplier || 1;
              const dice = atkDmgPart.dice || "d6";
              const bonus = atkDmgPart.bonus;
              // Format nicely: 4d12+15
              const sign = bonus >= 0 ? "+" : "";
              atkDmg = `${count}${dice}${bonus ? `${sign}${bonus}` : ''}`;
          }
      } else {
          atkDmg = atkDmgPart;
      }
  }

  const rawRange = sys.attack?.range || "melee";
  
  // Abilities
  let abilitiesHtml = "";
  if (json.items) {
      json.items.forEach((item: any) => {
          if (item.name && atkName && item.name.trim().toLowerCase() === atkName.trim().toLowerCase()) {
              return;
          }

          if (item.type === 'feature' || item.type === 'weapon') {
             const rawDesc = item.system?.description || "";
             const desc = formatDescription(rawDesc);
             
             // Extract Cost
             const actionId = Object.keys(item.system.actions || {})[0];
             const action = item.system.actions?.[actionId];
             
             let costDisplay = "";
             if (action && action.cost && Array.isArray(action.cost)) {
                 action.cost.forEach((c: any) => {
                     const label = c.key === 'fear' ? 'Medo' : 'Fadiga';
                     if (c.value > 0) costDisplay += `<span class="dh-cost-badge">${c.value} ${label}</span>`;
                 });
             }

             // Simplified ability layout for "Book Look"
             abilitiesHtml += `
            <div class="dh-ability-item">
                <strong class="dh-ability-name">${item.name}</strong> 
                <span class="dh-ability-type">(${action?.type === 'action' ? 'ação' : 'passiva'})</span>${costDisplay}: 
                ${desc}
            </div>`;
          }
      });
  }

  let experiencesHtml = "";
  if (sys.experiences) {
      const expList = Object.values(sys.experiences);
      if (expList.length > 0) {
        experiencesHtml = `
            <div class="dh-experiences-row">
                <span class="dh-exp-label">Experiências:</span>
                <span class="dh-exp-list">` + 
                expList.map((exp: any) => {
                    const val = exp.modifier ?? exp.value ?? 0;
                    const sign = val >= 0 ? "+" : ""; 
                    return `${exp.name} ${sign}${val}`;
                }).join(', ') +
            `</span></div>`;
      }
  }

  // --- STRUCTURE ASSEMBLY (Updated Order: Header -> Sub -> Flavor -> Motives -> Stats -> Exp -> ATAQUE -> Abilities) ---
  return `
    <div class="dh-stat-block">
        <div class="dh-header">
            <h1>${name}</h1>
        </div>
        
        <div class="dh-subheader">${roleDisplay}</div>
        
        ${description ? `<div class="dh-flavor">${description}</div>` : ''}
        
        ${motives ? `
        <div class="dh-motives-box">
            <span class="dh-motives-label">Motivações e táticas:</span>
            ${motives}
        </div>` : ''}
        
        <div class="dh-stats-strip">
            <div class="dh-stat-item">
                <span class="dh-stat-key">Dificuldade:</span>
                <span class="dh-stat-val val-diff">${difficulty}</span>
            </div>
            <span class="dh-stat-separator">|</span>
            <div class="dh-stat-item">
                <span class="dh-stat-key">Limiares:</span>
                <span class="dh-stat-val">
                    <span class="val-thresh-major">${major}</span>
                    <span class="dh-stat-separator">/</span>
                    <span class="val-thresh-severe">${severe}</span>
                </span>
            </div>
            <span class="dh-stat-separator">|</span>
            <div class="dh-stat-item">
                <span class="dh-stat-val val-hp">${hp} PV</span>
            </div>
            <span class="dh-stat-separator">|</span>
            <div class="dh-stat-item">
                <span class="dh-stat-val val-stress">${stress} PF</span>
            </div>
        </div>

        ${experiencesHtml}
        
        <div class="dh-section-title">ATAQUE</div>
        <div class="dh-main-attack">
            <div class="dh-atk-line">
                <strong class="dh-atk-bonus">+${attackBonus}</strong> | <strong class="dh-atk-name">${atkName}:</strong> ${rawRange} | <strong class="dh-atk-dmg">${atkDmg}</strong>
            </div>
            ${sys.attack.description ? `<div class="text-xs text-gray-400 mt-1 italic">${formatDescription(sys.attack.description)}</div>` : ''}
        </div>

        ${abilitiesHtml ? `<div class="dh-section-title">HABILIDADES</div><div class="dh-abilities-list">${abilitiesHtml}</div>` : ''}
    </div>
  `;
};
