
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import ReactMarkdown from 'react-markdown';

// Imports from split files
import { MonsterData, ThemeConfig, Language } from "./types";
import { translations } from "./localization";
import { Button, Input, Select } from "./components";
import { 
    STORAGE_KEY_LIBRARY, 
    STORAGE_KEY_LAST_ID, 
    STORAGE_KEY_API, 
    STORAGE_KEY_THEME,
    STORAGE_KEY_LANG,
    DEFAULT_THEME,
    saveLibrary,
    loadLibrary,
    generateId,
    enrichFoundryJson,
    sanitizeDamageType,
    parseDaggerheartDamage, 
    buildCost, 
    formatMarkdown
} from "./utils";
import { generateHtmlFromFoundry } from "./foundryMapper";
import { formatTacticalAnalysis } from "./analysisFormatter";

// NEW MODULAR AI IMPORTS
import { parseAiJson, callAiWithRetry, validateGoogleApiKey } from "./aiUtils";
import { getGenerationPrompt, generationSchema } from "./aiCreative";
import { getAutomationPrompt, automationSchema } from "./aiAutomation";
import { getAnalysisPrompt, getTranslationPrompt } from "./aiAnalysis";

// --- EXTERNAL COMPONENTS ---

// Defining ColorPicker OUTSIDE App prevents re-mounting on every change
const ColorPicker = ({ label, propKey, theme, onChange }: { 
    label: string, 
    propKey: keyof ThemeConfig, 
    theme: ThemeConfig, 
    onChange: (key: keyof ThemeConfig, val: string) => void 
}) => (
    <div className="flex items-center justify-between mb-2 group">
        <label className="text-xs text-gray-400 group-hover:text-gray-300 transition-colors">{label}</label>
        <div className="flex items-center gap-2">
          {/* Editable Hex Code Input */}
          <input 
              type="text" 
              value={theme[propKey]} 
              onChange={(e) => onChange(propKey, e.target.value)}
              className="w-20 bg-black/20 border border-gray-700 rounded text-[10px] font-mono px-2 py-1 text-gray-400 focus:text-white focus:border-[var(--ui-accent)] outline-none transition-all uppercase text-center"
              maxLength={9}
              placeholder="#000000"
          />
          
          {/* Color Swatch Wrapper for Custom Styling */}
          <div 
            className="relative w-8 h-8 rounded-md overflow-hidden border border-gray-600 shadow-sm hover:border-gray-400 transition-colors cursor-pointer"
            style={{ backgroundColor: theme[propKey] }} // Fallback preview if input type=color fails on invalid hex
          >
              <input 
                  type="color" 
                  value={theme[propKey].length === 7 ? theme[propKey] : "#000000"} // Input type color requires strict 7 char hex
                  onChange={(e) => onChange(propKey, e.target.value)}
                  className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 border-0 cursor-pointer opacity-0"
              />
          </div>
        </div>
    </div>
);

// Tutorial Modal Component
const TutorialModal = ({ isOpen, onClose, content, title }: { isOpen: boolean, onClose: () => void, content: string, title: string }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div className="bg-[var(--ui-bg-sidebar)] border border-gray-600 w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-xl shadow-2xl p-8 relative" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
                    <i className="fas fa-times text-xl"></i>
                </button>
                <h2 className="text-2xl font-serif text-[var(--ui-text-primary)] mb-6 border-b border-gray-700 pb-4 flex items-center gap-3">
                    <i className="fas fa-book-open text-[var(--ui-accent)]"></i>
                    {title}
                </h2>
                {/* Custom styling for the red warning block inside markdown */}
                <div className="prose prose-invert prose-sm max-w-none text-gray-300 [&>blockquote]:border-l-4 [&>blockquote]:border-red-500 [&>blockquote]:bg-red-900/20 [&>blockquote]:px-4 [&>blockquote]:py-2 [&>blockquote]:text-red-200">
                    <ReactMarkdown>{content}</ReactMarkdown>
                </div>
                <div className="mt-8 flex justify-end pt-4 border-t border-gray-700">
                    <Button onClick={onClose} variant="primary" className="px-6">Ok, Entendi!</Button>
                </div>
            </div>
        </div>
    );
};

// --- Main Application ---

const App = () => {
  const [monsters, setMonsters] = useState<MonsterData[]>([]);
  const [currentMonster, setCurrentMonster] = useState<MonsterData | null>(null);
  const [view, setView] = useState<"generator" | "library" | "settings">("generator");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>(""); 
  const [translating, setTranslating] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Settings State
  const [apiKey, setApiKey] = useState("");
  const [isValidatingKey, setIsValidatingKey] = useState(false);
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [language, setLanguage] = useState<Language>('pt-BR');
  const [showTutorial, setShowTutorial] = useState(false);

  // Form State (Strings for UI)
  const [monsterName, setMonsterName] = useState("");
  const [tier, setTier] = useState("Tier 1");
  const [environment, setEnvironment] = useState("");
  const [role, setRole] = useState("Standard (Padrão)");
  const [description, setDescription] = useState("");
  
  // Import State
  const [showImport, setShowImport] = useState(false);
  const [jsonPaste, setJsonPaste] = useState("");

  const statBlockRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get current translation text
  const t = translations[language];

  // Helper to sync defaults when language changes
  useEffect(() => {
      // Set defaults for dropdowns if empty (first run or change)
      if (!environment) setEnvironment(t.environments[0]);
      if (!role) setRole(t.roles[1]); // Default to Standard
      if (!tier) setTier(t.tiers[0]);
  }, [language]);

  useEffect(() => {
    // Load Library
    const loadedMonsters = loadLibrary();
    setMonsters(loadedMonsters);

    const lastId = localStorage.getItem(STORAGE_KEY_LAST_ID);
    if (lastId && loadedMonsters.length > 0) {
      const found = loadedMonsters.find(m => m.id === lastId);
      if (found) {
        setCurrentMonster(found);
      }
    }

    // Load API Key
    const cachedKey = localStorage.getItem(STORAGE_KEY_API);
    if (cachedKey) {
        setApiKey(cachedKey);
    }

    // Load Theme
    const cachedTheme = localStorage.getItem(STORAGE_KEY_THEME);
    if (cachedTheme) {
        try {
            setTheme({ ...DEFAULT_THEME, ...JSON.parse(cachedTheme) });
        } catch(e) { console.error("Theme parse error", e); }
    }

    // Load Language
    const cachedLang = localStorage.getItem(STORAGE_KEY_LANG) as Language;
    if (cachedLang && ['pt-BR', 'en-US', 'es-ES'].includes(cachedLang)) {
        setLanguage(cachedLang);
    }
  }, []);

  useEffect(() => {
    if (currentMonster) {
      localStorage.setItem(STORAGE_KEY_LAST_ID, currentMonster.id);
    } else {
      localStorage.removeItem(STORAGE_KEY_LAST_ID);
    }
  }, [currentMonster]);

  // --- THEME APPLICATION EFFECT ---
  useEffect(() => {
      const root = document.documentElement;
      // ... (Theme props are the same)
      root.style.setProperty('--card-bg-start', theme.cardBgStart);
      root.style.setProperty('--card-bg-end', theme.cardBgEnd);
      root.style.setProperty('--card-border', theme.cardBorder);
      root.style.setProperty('--card-text-header', theme.cardTextHeader);
      root.style.setProperty('--card-text-main', theme.cardTextMain);
      root.style.setProperty('--card-accent', theme.cardAccent);
      root.style.setProperty('--card-val-diff', theme.cardValDiff);
      root.style.setProperty('--card-val-hp', theme.cardValHp);
      root.style.setProperty('--card-val-stress', theme.cardValStress);
      root.style.setProperty('--card-val-thresh-major', theme.cardValThreshMajor);
      root.style.setProperty('--card-val-thresh-severe', theme.cardValThreshSevere);
      root.style.setProperty('--card-val-damage', theme.cardValDamage);
      root.style.setProperty('--font-header', theme.fontHeader);
      root.style.setProperty('--font-body', theme.fontBody);
      root.style.setProperty('--ui-bg-main', theme.uiBgMain);
      root.style.setProperty('--ui-bg-sidebar', theme.uiBgSidebar);
      root.style.setProperty('--ui-text-primary', theme.uiTextPrimary);
      root.style.setProperty('--ui-accent', theme.uiAccent);

  }, [theme]);

  const handleThemeChange = (key: keyof ThemeConfig, value: string) => {
      const newTheme = { ...theme, [key]: value };
      setTheme(newTheme);
      localStorage.setItem(STORAGE_KEY_THEME, JSON.stringify(newTheme));
  };
  
  const changeLanguage = (lang: Language) => {
      setLanguage(lang);
      localStorage.setItem(STORAGE_KEY_LANG, lang);
  };

  const resetTheme = () => {
      setTheme(DEFAULT_THEME);
      localStorage.removeItem(STORAGE_KEY_THEME);
  };

  // --- API KEY MANAGEMENT ---
  const saveApiKeyToCache = async () => {
      if (!apiKey.trim()) {
          alert(t.apiKeyError);
          return;
      }
      setIsValidatingKey(true);
      const isValid = await validateGoogleApiKey(apiKey.trim());
      setIsValidatingKey(false);

      if (isValid) {
          localStorage.setItem(STORAGE_KEY_API, apiKey.trim());
          alert(t.apiKeySuccess);
          setError(null);
      } else {
          alert("Error: Key invalid.");
      }
  };

  const clearAllData = () => {
      if (confirm("⚠️ " + t.btnReset + "?")) {
          localStorage.clear();
          setMonsters([]);
          setCurrentMonster(null);
          setApiKey("");
          localStorage.removeItem(STORAGE_KEY_LIBRARY);
          localStorage.removeItem(STORAGE_KEY_LAST_ID);
          localStorage.removeItem(STORAGE_KEY_API);
          localStorage.removeItem(STORAGE_KEY_THEME);
          setTheme(DEFAULT_THEME);
      }
  };

  // Helper to map UI Role to System Role using Keywords in all languages
  const mapRoleToInternal = (uiRole: string) => {
      const lower = uiRole.toLowerCase();
      if (lower.includes("minion") || lower.includes("horda")) return "minion";
      if (lower.includes("solo") || lower.includes("boss") || lower.includes("jefe")) return "solo";
      if (lower.includes("elite")) return "elite";
      if (lower.includes("leader") || lower.includes("líder")) return "leader";
      return "standard";
  };

  // Common Error Handler
  const handleApiError = (err: any, defaultMsg: string) => {
      console.error(err);
      let msg = err.message || defaultMsg;
      if (msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED")) {
          msg = "⚠️ API Rate Limit / Quota Exceeded (Error 429).";
      }
      setError(msg);
  };

  const getAiInstance = () => {
      if (!apiKey) {
          throw new Error(t.apiKeyError);
      }
      return new GoogleGenAI({ apiKey: apiKey });
  };

  // --- MAIN GENERATION LOGIC ---
  const handleGenerate = async () => {
    if (!apiKey) {
        alert(t.apiKeyError);
        return;
    }
    
    setLoading(true);
    setCurrentMonster(null); // Clear current monster to show loading state effectively
    setError(null);
    setView("generator");

    try {
      const ai = getAiInstance();
      const internalRole = mapRoleToInternal(role); 
      const numericTier = parseInt(tier.replace(/\D/g, '')) || 1;
      
      setLoadingStep(`${t.btnGenerating} (${internalRole})...`);
      
      const creativePrompt = getGenerationPrompt(
          monsterName, 
          tier, 
          environment, 
          internalRole, 
          description,
          language // Pass current language
      );

      const creativeResponse = await callAiWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ parts: [{ text: creativePrompt }] }],
        config: {
            responseMimeType: "application/json",
            responseSchema: generationSchema,
            maxOutputTokens: 8000,
        }
      }));
      
      const creativeData = parseAiJson(creativeResponse.text || "{}");
      creativeData.type = internalRole; 
      creativeData.tier = numericTier; 

      // Apply Strict Formatting to Analysis immediately
      if (creativeData.analysis) {
          creativeData.analysis = formatTacticalAnalysis(creativeData.analysis);
      }

      setLoadingStep("Configurando automação e efeitos...");
      
      const automationPrompt = getAutomationPrompt(JSON.stringify(creativeData));

      const automationResponse = await callAiWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [{ parts: [{ text: automationPrompt }] }],
          config: {
              responseMimeType: "application/json",
              responseSchema: automationSchema, 
              maxOutputTokens: 8000,
          }
      }));

      const automationData = parseAiJson(automationResponse.text || "{}");
      const baseFoundryData = enrichFoundryJson(creativeData, creativeData.analysis);
      baseFoundryData.system.type = internalRole;
      baseFoundryData.system.tier = numericTier;

      if (automationData.items && Array.isArray(automationData.items)) {
          // ... (Automation Mapping logic remains the same, assuming AI returns consistent schema)
          baseFoundryData.items = automationData.items.map((item: any) => {
              const itemId = item._id || generateId();
              const actionsMap: any = {};
              let descAppend = ""; 

              if (item.system && Array.isArray(item.system.actionsList)) {
                  item.system.actionsList.forEach((act: any) => {
                      const actId = generateId(16);
                      let finalDamageString = null;
                      if (item.system.description) {
                         const match = item.system.description.match(/(\d+d\d+(\s*[+\-]\s*\d+)?)/i);
                         if (match) {
                             finalDamageString = match[0].replace(/\s/g, '');
                         }
                      }
                      if (!finalDamageString) {
                          finalDamageString = act.damageFormula;
                      }
                      if (finalDamageString && typeof finalDamageString === 'string') {
                          finalDamageString = finalDamageString.replace(/<[^>]*>/g, '').trim();
                      }

                      let damageParts: any[] = [];
                      if (finalDamageString && finalDamageString !== "0" && finalDamageString !== "") {
                          const damageObject = parseDaggerheartDamage(finalDamageString);
                          const damageTypeArray = [sanitizeDamageType(act.damageType)]; 
                          damageParts = [{ value: damageObject, type: damageTypeArray }];
                      }

                      const costs: any[] = [];
                      const costLabels: string[] = [];
                      
                      if (act.fearCost && act.fearCost > 0) {
                          costs.push(buildCost("fear", act.fearCost, itemId));
                          costLabels.push(`${act.fearCost} Fear`);
                      }
                      if (act.stressCost && act.stressCost > 0) {
                          costs.push(buildCost("stress", act.stressCost, itemId));
                          costLabels.push(`${act.stressCost} Stress`);
                      }
                      if (costLabels.length > 0) {
                          descAppend = `<br><strong>Cost:</strong> ${costLabels.join(", ")}`;
                      }

                      const actionType = act.type || "action";

                      actionsMap[actId] = {
                          _id: actId,
                          itemId: itemId, 
                          name: act.name,
                          type: actionType, 
                          actionType: "action",
                          img: "icons/svg/item-bag.svg",
                          damage: { parts: damageParts },
                          roll: {
                              bonus: 0,
                              type: actionType === "attack" ? "attack" : "", 
                              diceRolling: { dice: "d20", flatMultiplier: 1, multiplier: "flat", compare: null, treshold: null }
                          }, 
                          cost: costs,
                          systemPath: "actions",
                          originItem: { type: "itemCollection" },
                          baseAction: false
                      };
                  });
              }

              return {
                  ...item,
                  _id: itemId,
                  img: item.img || "icons/svg/item-bag.svg",
                  system: {
                      ...item.system,
                      description: (item.system.description || "") + descAppend,
                      actionsList: undefined, 
                      actions: actionsMap
                  }
              };
          });
      }

      const finalJson = baseFoundryData;
      const generatedHtml = generateHtmlFromFoundry(finalJson);

      const newMonster: MonsterData = {
        id: generateId(),
        name: creativeData.name || monsterName || t.generateTitle,
        tier: numericTier.toString(), 
        htmlContent: generatedHtml,
        foundryJson: finalJson,
        analysis: creativeData.analysis,
        timestamp: Date.now(),
        isImported: false 
      };

      setCurrentMonster(newMonster);
      const updatedLibrary = [newMonster, ...monsters];
      setMonsters(updatedLibrary);
      saveLibrary(updatedLibrary);

    } catch (err: any) {
      handleApiError(err, "Generation Error.");
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  const handleGenerateAnalysisOnly = async () => {
     if (!currentMonster) {
        setError("No monster selected.");
        return;
    }
    if (!apiKey) {
        alert(t.apiKeyError);
        return;
    }
    setAnalyzing(true);
    setError(null);

    try {
        const ai = getAiInstance();
        // Pass language to analysis prompt
        const prompt = getAnalysisPrompt(JSON.stringify(currentMonster.foundryJson), language);
        const response = await callAiWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ parts: [{ text: prompt }] }],
            config: { maxOutputTokens: 2000 } // Reduced token limit to enforce conciseness
        }));
        
        let newAnalysis = response.text || "";
        // Strict formatting enforced
        newAnalysis = formatTacticalAnalysis(newAnalysis);

        const enrichedJson = enrichFoundryJson(currentMonster.foundryJson, newAnalysis);
        const updatedMonster = { ...currentMonster, foundryJson: enrichedJson, analysis: newAnalysis };
        setCurrentMonster(updatedMonster);
        
        const exists = monsters.find(m => m.id === currentMonster.id);
        if (exists) {
            const updatedLibrary = monsters.map(m => m.id === currentMonster.id ? updatedMonster : m);
            setMonsters(updatedLibrary);
            saveLibrary(updatedLibrary);
        }

    } catch (err: any) {
        handleApiError(err, "Analysis Error.");
    } finally {
        setAnalyzing(false);
    }
  };

  const handleTranslate = async () => {
    if (!currentMonster) {
        setError("No monster selected.");
        return;
    }
    if (!apiKey) {
        alert(t.apiKeyError);
        return;
    }
    setTranslating(true);
    setError(null);

    try {
        const ai = getAiInstance();
        
        // Use the FULL Foundry JSON to ensure we don't miss properties or IDs
        const sourceJson = {
            foundryJson: currentMonster.foundryJson,
            analysis: currentMonster.analysis
        };

        const prompt = getTranslationPrompt(JSON.stringify(sourceJson), language);
        
        const response = await callAiWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ parts: [{ text: prompt }] }],
            config: { 
                responseMimeType: "application/json", 
                maxOutputTokens: 8192 // Ensure enough space for the full JSON
            }
        }));

        const data = parseAiJson(response.text || "{}");
        
        // --- ROBUST MERGING LOGIC ---
        // We use the ORIGINAL data as the source of truth for structure,
        // and only overlay translations where available.
        const original = currentMonster.foundryJson;
        const translated = data.foundryJson || {};
        
        const mergedFoundryJson = {
            ...original,
            name: translated.name || original.name,
            system: {
                ...original.system,
                description: translated.system?.description || original.system?.description,
                motivesAndTactics: translated.system?.motivesAndTactics || original.system?.motivesAndTactics,
                biography: translated.system?.biography || original.system?.biography,
                notes: translated.system?.notes || original.system?.notes,
                attack: {
                    ...original.system.attack,
                    name: translated.system?.attack?.name || original.system.attack.name,
                    // Keep damage formulas and ranges, only update description if present
                    description: translated.system?.attack?.description || original.system.attack.description
                },
                experiences: translated.system?.experiences || original.system?.experiences
            },
            // CRITICAL: Prevent Items from disappearing
            items: original.items?.map((origItem: any) => {
                const transItem = translated.items?.find((ti: any) => ti._id === origItem._id);
                if (transItem) {
                    return {
                        ...origItem, // Keep original IDs, flags, types, etc.
                        name: transItem.name || origItem.name,
                        system: {
                            ...origItem.system, // Keep original system data (actions, damages, costs)
                            description: transItem.system?.description || origItem.system?.description
                        }
                    };
                }
                return origItem; // If not returned by AI, keep original as is
            }) || []
        };
        
        // Handle Analysis
        const translatedAnalysis = data.analysis || currentMonster.analysis;
        const formattedAnalysis = formatTacticalAnalysis(translatedAnalysis);

        // Re-enrich to ensure internal consistency (Flag updates)
        const enrichedJson = enrichFoundryJson(mergedFoundryJson, formattedAnalysis);
        const newHtml = generateHtmlFromFoundry(enrichedJson);

        const translatedMonster: MonsterData = {
            ...currentMonster,
            htmlContent: newHtml,
            foundryJson: enrichedJson,
            analysis: formattedAnalysis,
            name: enrichedJson.name || currentMonster.name
        };

        setCurrentMonster(translatedMonster);
        const exists = monsters.find(m => m.id === currentMonster.id);
        if (exists) {
            const updatedLibrary = monsters.map(m => m.id === currentMonster.id ? translatedMonster : m);
            setMonsters(updatedLibrary);
            saveLibrary(updatedLibrary);
        }
        alert("Translate Success!");

    } catch (err: any) {
        handleApiError(err, "Translate Error.");
    } finally {
        setTranslating(false);
    }
  };

  const saveMonster = () => {
    if (!currentMonster) return;
    const exists = monsters.find((m) => m.id === currentMonster.id);
    let updatedLibrary;
    if (exists) {
        updatedLibrary = monsters.map((m) => m.id === currentMonster.id ? currentMonster : m);
    } else {
        updatedLibrary = [currentMonster, ...monsters];
    }
    setMonsters(updatedLibrary);
    saveLibrary(updatedLibrary);
    alert(t.btnSave + "!");
  };

  const deleteMonster = (id: string) => {
    const updated = monsters.filter((m) => m.id !== id);
    setMonsters(updated);
    saveLibrary(updated);
    if (currentMonster?.id === id) {
        setCurrentMonster(null);
        localStorage.removeItem(STORAGE_KEY_LAST_ID);
    }
  };

  const loadMonster = (monster: MonsterData) => {
    setCurrentMonster(monster);
    setView("generator");
  };

  const processImportedJson = (json: any) => {
      try {
        const enrichedJson = enrichFoundryJson(json);
        const html = generateHtmlFromFoundry(enrichedJson);
        let extractedAnalysis = enrichedJson.flags?.['daggerheart-generator']?.analysis;
        
        if (extractedAnalysis) {
            extractedAnalysis = formatTacticalAnalysis(extractedAnalysis);
        } else if (enrichedJson.system?.notes) {
             // Fallback: try to extract text from notes if valid
             extractedAnalysis = formatTacticalAnalysis(enrichedJson.system.notes.replace(/<[^>]*>?/gm, ''));
        }

        const newMonster: MonsterData = {
            id: generateId(),
            name: enrichedJson.name || "Imported",
            tier: enrichedJson.system?.tier || "?",
            htmlContent: html,
            foundryJson: enrichedJson,
            analysis: extractedAnalysis || "Analysis not found. Click 'Generate Tactics'.",
            timestamp: Date.now(),
            isImported: true 
        };
        const updatedLibrary = [newMonster, ...monsters];
        setMonsters(updatedLibrary);
        saveLibrary(updatedLibrary);
        setCurrentMonster(newMonster);
        setView("generator");
        alert("Success!");
        setShowImport(false);
        setJsonPaste("");
      } catch (e: any) {
          console.error(e);
          setError("Import Error: " + e.message);
      }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const json = JSON.parse(event.target?.result as string);
              processImportedJson(json);
          } catch (e) { setError("Invalid JSON."); }
      };
      reader.readAsText(file);
      e.target.value = "";
  };

  const handlePasteImport = () => {
      try {
          const json = JSON.parse(jsonPaste);
          processImportedJson(json);
      } catch(e) { setError("Invalid JSON String."); }
  };

  const downloadImage = async () => {
    if (!statBlockRef.current) return;
    try {
      // @ts-ignore
      const dataUrl = await window.htmlToImage.toPng(statBlockRef.current, {
        pixelRatio: 3, 
        style: { 
            margin: '0',
            height: 'auto', // Force full height
            overflow: 'visible', // Ensure no scrollbars clip content
            maxHeight: 'none',
            display: 'block'
        },
        skipFonts: true, 
        cacheBust: true, 
        filter: (node: any) => true,
        width: statBlockRef.current.offsetWidth,
        height: statBlockRef.current.scrollHeight // Explicitly use scrollHeight
      });
      const link = document.createElement("a");
      link.download = `${currentMonster?.name || "monster"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) { 
        console.error("Image Error", err);
        alert("Error generating image.");
    }
  };

  const downloadJson = () => {
    if (!currentMonster) return;
    const finalJson = enrichFoundryJson(currentMonster.foundryJson, currentMonster.analysis);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(finalJson, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `${currentMonster.name.replace(/\s+/g, '_')}_Foundry.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };
  
  // UI Block Overlay
  const isProcessing = translating || analyzing;

  return (
    <div className="flex h-screen w-full bg-[var(--ui-bg-main)] text-[var(--ui-text-primary)] overflow-hidden font-sans transition-colors duration-300 relative">
      
      {/* PROCESSING OVERLAY */}
      {isProcessing && (
          <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
              <div className="text-[var(--ui-accent)] text-5xl mb-4">
                  <i className="fas fa-circle-notch fa-spin"></i>
              </div>
              <h2 className="text-2xl font-serif font-bold text-white">{t.processingTitle}</h2>
              <p className="text-gray-400 mt-2">{translating ? t.btnTranslating : "Analisando táticas..."}</p>
          </div>
      )}

      <TutorialModal 
         isOpen={showTutorial} 
         onClose={() => setShowTutorial(false)} 
         content={t.tutorialContent} 
         title={t.tutorialTitle} 
      />

      {/* SIDEBAR (WIDENED & OVERFLOW FIXED) */}
      <div className={`w-80 md:w-96 flex-shrink-0 flex flex-col border-r border-gray-800 bg-[var(--ui-bg-sidebar)] transition-colors h-full ${isProcessing ? 'pointer-events-none opacity-50' : ''}`}>
        {/* Sidebar Header */}
        <div className="p-5 border-b border-gray-800">
            <h1 className="font-serif font-bold text-2xl tracking-tight bg-gradient-to-r from-[var(--ui-accent)] to-purple-400 bg-clip-text text-transparent drop-shadow-sm flex items-center justify-between">
                <span><i className="fas fa-dragon mr-2"></i> {t.appTitle}</span>
                <button 
                    onClick={() => setShowTutorial(true)} 
                    className="text-yellow-400 hover:text-yellow-200 transition-colors text-lg drop-shadow-[0_0_5px_rgba(250,204,21,0.5)]"
                >
                    <i className="far fa-question-circle"></i>
                </button>
            </h1>
            <p className="text-xs text-gray-500 mt-1">{t.appSubtitle}</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-800">
            <button onClick={() => setView("generator")} className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-all ${view === "generator" ? "border-b-2 border-[var(--ui-accent)] text-[var(--ui-text-primary)] bg-[var(--ui-bg-main)]" : "text-gray-500 hover:text-gray-300 hover:bg-gray-800/50"}`}>
               {t.navGenerator}
            </button>
            <button onClick={() => setView("library")} className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-all ${view === "library" ? "border-b-2 border-[var(--ui-accent)] text-[var(--ui-text-primary)] bg-[var(--ui-bg-main)]" : "text-gray-500 hover:text-gray-300 hover:bg-gray-800/50"}`}>
               {t.navLibrary}
            </button>
            <button onClick={() => setView("settings")} className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-all ${view === "settings" ? "border-b-2 border-[var(--ui-accent)] text-[var(--ui-text-primary)] bg-[var(--ui-bg-main)]" : "text-gray-500 hover:text-gray-300 hover:bg-gray-800/50"}`}>
               <i className="fas fa-cog"></i>
            </button>
        </div>

        {/* Sidebar Content Area */}
        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
            
            {/* VIEW: GENERATOR */}
            {view === "generator" && (
                <div className="space-y-5 animate-fade-in">
                    
                    {/* API Key Section */}
                    <div className="bg-black/30 p-4 rounded-lg border border-gray-700/50">
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-2">{t.apiKeyLabel}</label>
                        <div className="flex gap-2">
                            <input 
                                type="password" 
                                value={apiKey} 
                                onChange={(e) => setApiKey(e.target.value)} 
                                placeholder={t.apiKeyPlaceholder}
                                className="flex-1 bg-gray-900 border border-gray-700 rounded px-2 py-1 text-sm text-white focus:border-[var(--ui-accent)] outline-none"
                            />
                            <button 
                                onClick={saveApiKeyToCache}
                                disabled={isValidatingKey}
                                className="bg-[var(--ui-accent)] hover:bg-indigo-500 text-white px-3 py-1 rounded text-xs font-bold transition-colors disabled:opacity-50"
                            >
                                {isValidatingKey ? "..." : t.apiKeySave}
                            </button>
                        </div>
                    </div>

                    {/* Import Section */}
                    <div className="border-t border-gray-800 pt-4">
                        <button 
                            onClick={() => setShowImport(!showImport)}
                            className="w-full flex items-center justify-between text-xs font-bold text-gray-400 uppercase hover:text-white transition-colors mb-2"
                        >
                            <span><i className="fas fa-file-import mr-2"></i> {t.importTitle}</span>
                            <i className={`fas fa-chevron-${showImport ? 'up' : 'down'}`}></i>
                        </button>
                        
                        {showImport && (
                            <div className="bg-gray-800/30 p-3 rounded-lg border border-dashed border-gray-600 space-y-3 animate-fade-in-down">
                                <input 
                                    type="file" 
                                    accept=".json"
                                    ref={fileInputRef}
                                    onChange={handleFileUpload}
                                    className="hidden" 
                                />
                                <Button onClick={() => fileInputRef.current?.click()} variant="secondary" className="w-full text-xs py-2">
                                    <i className="fas fa-upload mr-2"></i> {t.importBtnFile}
                                </Button>
                                <div className="text-center text-[10px] text-gray-500 uppercase font-bold tracking-widest">{t.importOr}</div>
                                <textarea
                                    value={jsonPaste}
                                    onChange={(e) => setJsonPaste(e.target.value)}
                                    placeholder={t.importPlaceholder}
                                    className="w-full h-20 bg-gray-900 border border-gray-700 rounded p-2 text-xs font-mono text-gray-300 focus:border-[var(--ui-accent)] outline-none resize-none"
                                />
                                <Button onClick={handlePasteImport} disabled={!jsonPaste} variant="primary" className="w-full text-xs py-1">
                                    {t.importBtnText}
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="border-t border-gray-800 pt-4 space-y-4">
                        <h3 className="text-xs font-bold text-[var(--ui-accent)] uppercase tracking-wider">{t.generateTitle}</h3>
                        
                        <Input label={t.labelName} value={monsterName} onChange={setMonsterName} placeholder={t.placeholderName} />
                        
                        <div className="grid grid-cols-2 gap-3">
                            <Select label={t.labelTier} value={tier} onChange={setTier} options={t.tiers} />
                            <Select label={t.labelRole} value={role} onChange={setRole} options={t.roles} />
                        </div>

                        <Select label={t.labelEnvironment} value={environment} onChange={setEnvironment} options={t.environments} />

                        <div className="mb-4">
                            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">{t.labelDesc}</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder={t.placeholderDesc}
                                className="w-full h-24 bg-gray-950 border border-gray-700 text-gray-100 rounded-md px-3 py-2 text-sm focus:border-[var(--ui-accent)] focus:ring-1 focus:ring-[var(--ui-accent)] transition-colors resize-none"
                            />
                        </div>

                        <div className="flex gap-2 pt-2">
                            <Button 
                                onClick={handleGenerate} 
                                disabled={loading || !apiKey} 
                                className="flex-1 shadow-indigo-500/20"
                                variant="primary"
                            >
                                {loading ? (
                                    <><i className="fas fa-circle-notch fa-spin mr-2"></i> {loadingStep}</>
                                ) : (
                                    <><i className="fas fa-sparkles mr-2"></i> {t.btnGenerate}</>
                                )}
                            </Button>
                            <Button onClick={() => { setMonsterName(""); setDescription(""); }} variant="ghost" className="px-3" icon="trash" />
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW: LIBRARY */}
            {view === "library" && (
                <div className="space-y-4 animate-fade-in">
                     <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">{t.libraryTitle}</h3>
                     {monsters.length === 0 ? (
                         <div className="text-center text-gray-500 py-10 italic">{t.libraryEmpty}</div>
                     ) : (
                         monsters.map((m) => (
                             <div key={m.id} className={`p-3 rounded-lg border transition-all cursor-pointer group relative ${currentMonster?.id === m.id ? "bg-[var(--ui-accent)]/10 border-[var(--ui-accent)]" : "bg-gray-800/40 border-gray-700 hover:border-gray-500"}`} onClick={() => loadMonster(m)}>
                                 <div className="flex justify-between items-start">
                                     <div>
                                         <h4 className="font-bold text-sm text-gray-200">{m.name}</h4>
                                         <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                                            <span className="bg-black/30 px-1.5 rounded">{m.tier}</span>
                                            <span>{new Date(m.timestamp).toLocaleDateString()}</span>
                                            {m.isImported && <i className="fas fa-file-import text-blue-400" title="Imported"></i>}
                                         </div>
                                     </div>
                                     <button 
                                        onClick={(e) => { e.stopPropagation(); deleteMonster(m.id); }}
                                        className="text-gray-600 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                     >
                                         <i className="fas fa-trash"></i>
                                     </button>
                                 </div>
                             </div>
                         ))
                     )}
                </div>
            )}

            {/* VIEW: SETTINGS */}
            {view === "settings" && (
                <div className="space-y-6 animate-fade-in pb-10">
                    <div>
                        <h3 className="text-lg font-serif font-bold text-white mb-1">{t.settingsTitle}</h3>
                        <p className="text-xs text-gray-500">{t.settingsSubtitle}</p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase">Language / Idioma</label>
                        <div className="flex gap-2">
                            {(['pt-BR', 'en-US', 'es-ES'] as Language[]).map(lang => (
                                <button 
                                    key={lang}
                                    onClick={() => changeLanguage(lang)}
                                    className={`px-3 py-1 rounded text-xs border ${language === lang ? 'bg-[var(--ui-accent)] border-[var(--ui-accent)] text-white' : 'bg-transparent border-gray-700 text-gray-400 hover:border-gray-500'}`}
                                >
                                    {lang}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Theme Sections */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                            <h4 className="text-sm font-bold text-gray-300">{t.sectionCard}</h4>
                            <button onClick={resetTheme} className="text-[10px] text-[var(--ui-accent)] hover:underline">{t.btnDefault}</button>
                        </div>
                        
                        <div className="space-y-4">
                            <div>
                                <h5 className="text-[10px] font-bold text-gray-500 uppercase mb-2">{t.groupBg}</h5>
                                <ColorPicker label={t.settingsLabelStart} propKey="cardBgStart" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelEnd} propKey="cardBgEnd" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelBorder} propKey="cardBorder" theme={theme} onChange={handleThemeChange} />
                            </div>
                            
                            <div>
                                <h5 className="text-[10px] font-bold text-gray-500 uppercase mb-2">{t.groupText}</h5>
                                <ColorPicker label={t.settingsLabelTextHeader} propKey="cardTextHeader" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelTextBody} propKey="cardTextMain" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelAccent} propKey="cardAccent" theme={theme} onChange={handleThemeChange} />
                            </div>

                            <div>
                                <h5 className="text-[10px] font-bold text-gray-500 uppercase mb-2">{t.groupNumbers}</h5>
                                <ColorPicker label={t.settingsLabelDiff} propKey="cardValDiff" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelHp} propKey="cardValHp" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelStress} propKey="cardValStress" theme={theme} onChange={handleThemeChange} />
                            </div>

                            <div>
                                <h5 className="text-[10px] font-bold text-gray-500 uppercase mb-2">{t.groupDamage}</h5>
                                <ColorPicker label={t.settingsLabelThreshMajor} propKey="cardValThreshMajor" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelThreshSevere} propKey="cardValThreshSevere" theme={theme} onChange={handleThemeChange} />
                                <ColorPicker label={t.settingsLabelDamage} propKey="cardValDamage" theme={theme} onChange={handleThemeChange} />
                            </div>
                        </div>
                    </div>
                    
                    <div className="space-y-4 pt-4 border-t border-gray-800">
                        <h4 className="text-sm font-bold text-gray-300">{t.sectionUI}</h4>
                        <ColorPicker label={t.settingsLabelBgMain} propKey="uiBgMain" theme={theme} onChange={handleThemeChange} />
                        <ColorPicker label={t.settingsLabelBgSidebar} propKey="uiBgSidebar" theme={theme} onChange={handleThemeChange} />
                        <ColorPicker label={t.settingsLabelTextPrimary} propKey="uiTextPrimary" theme={theme} onChange={handleThemeChange} />
                        <ColorPicker label={t.settingsLabelUiAccent} propKey="uiAccent" theme={theme} onChange={handleThemeChange} />
                    </div>

                    <div className="bg-blue-900/20 border border-blue-800 p-3 rounded text-xs text-blue-200">
                        <i className="fas fa-info-circle mr-1"></i> {t.infoAutoSave}
                    </div>

                    <Button onClick={clearAllData} variant="danger" className="w-full mt-8 text-xs">
                        <i className="fas fa-skull mr-2"></i> Factory Reset
                    </Button>
                </div>
            )}
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className={`flex-1 flex flex-col h-full relative overflow-hidden bg-dot-pattern ${isProcessing ? 'pointer-events-none' : ''}`}>
          {loading ? (
             // LOADING STATE VIEW - Replaces Split View
             <div className="flex-1 flex flex-col items-center justify-center bg-[var(--ui-bg-main)] animate-fade-in">
                 <div className="text-[var(--ui-accent)] text-6xl mb-6">
                     <i className="fas fa-dice-d20 fa-spin"></i>
                 </div>
                 <h2 className="text-xl font-serif font-bold text-white mb-2">{t.loadingTitle}</h2>
                 <p className="text-sm text-gray-400">{loadingStep}</p>
             </div>
          ) : currentMonster ? (
              <div className="flex-1 flex flex-col h-full overflow-hidden">
                  {/* Toolbar */}
                  <div className="h-14 border-b border-gray-800 flex items-center justify-between px-6 bg-[var(--ui-bg-main)]/80 backdrop-blur-md z-10 shrink-0">
                      <div className="flex items-center gap-4">
                          <h2 className="font-serif font-bold text-lg text-[var(--ui-text-primary)] truncate max-w-[200px]">{currentMonster.name}</h2>
                          <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700">{currentMonster.tier}</span>
                      </div>
                      <div className="flex items-center gap-2">
                          <Button onClick={downloadImage} variant="secondary" className="text-xs px-3 py-1.5" icon="camera">{t.btnImage}</Button>
                          <Button onClick={downloadJson} variant="secondary" className="text-xs px-3 py-1.5" icon="code">{t.btnJson}</Button>
                          <Button onClick={handleTranslate} disabled={translating} variant="secondary" className="text-xs px-3 py-1.5">
                              {translating ? t.btnTranslating : <><i className="fas fa-language mr-1"></i> {t.btnTranslate}</>}
                          </Button>
                          <Button onClick={saveMonster} variant="primary" className="text-xs px-3 py-1.5">
                              <i className="fas fa-save mr-1"></i> {t.btnSave}
                          </Button>
                      </div>
                  </div>

                  {/* Split View Content */}
                  <div className="flex-1 flex overflow-hidden">
                      {/* Left: Card Visual */}
                      <div className="flex-1 overflow-y-auto p-8 flex items-start justify-center bg-[var(--ui-bg-main)] relative">
                           <div className="max-w-2xl w-full">
                               {/* Render HTML content safely */}
                               <div 
                                  ref={statBlockRef}
                                  dangerouslySetInnerHTML={{ __html: currentMonster.htmlContent }} 
                                  contentEditable
                                  suppressContentEditableWarning
                                  onBlur={(e) => {
                                      // Allow simple text edits to stick to HTML state
                                      const newHtml = e.currentTarget.innerHTML;
                                      setCurrentMonster({ ...currentMonster, htmlContent: newHtml });
                                  }}
                                  className="outline-none"
                               />
                           </div>
                      </div>

                      {/* Right: Analysis Panel */}
                      <div className="w-[400px] border-l border-gray-800 bg-[var(--ui-bg-sidebar)] flex flex-col shrink-0">
                           <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[var(--ui-bg-sidebar)]">
                               <h3 className="font-bold text-sm text-[var(--ui-accent)] uppercase tracking-wider">
                                   <i className="fas fa-chess-knight mr-2"></i> {t.analysisTitle}
                               </h3>
                               {/* Added Generate Tactics button back ONLY for Imported Monsters */}
                               {currentMonster.isImported && (
                                   <button onClick={handleGenerateAnalysisOnly} disabled={analyzing} className="text-xs text-gray-400 hover:text-white transition-colors">
                                       {analyzing ? <i className="fas fa-spin fa-sync"></i> : <i className="fas fa-sync"></i>} {t.btnAnalysis}
                                   </button>
                               )}
                           </div>
                           <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                               <div className="prose prose-invert prose-sm prose-h2:text-[var(--ui-accent)] prose-h2:border-b prose-h2:border-gray-700 prose-h2:pb-2 prose-h2:mt-6 prose-p:text-gray-300">
                                   <ReactMarkdown>{currentMonster.analysis}</ReactMarkdown>
                               </div>
                           </div>
                      </div>
                  </div>
              </div>
          ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-600 space-y-4">
                  <div className="w-20 h-20 rounded-full bg-gray-900 flex items-center justify-center">
                      <i className="fas fa-dragon text-4xl text-gray-700"></i>
                  </div>
                  <div className="text-center">
                      <h3 className="text-lg font-bold text-gray-400">{t.emptyStateTitle}</h3>
                      <p className="text-sm">{t.emptyStateSubtitle}</p>
                  </div>
              </div>
          )}
      </div>

      {/* ERROR TOAST */}
      {error && (
          <div className="fixed bottom-5 right-5 bg-red-900/90 text-white px-6 py-4 rounded-lg shadow-2xl border border-red-700 animate-slide-up z-50 max-w-sm flex items-start gap-3">
              <i className="fas fa-exclamation-triangle mt-1"></i>
              <div>
                  <h4 className="font-bold text-sm mb-1">Error</h4>
                  <p className="text-xs opacity-90">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="ml-auto text-red-200 hover:text-white">
                  <i className="fas fa-times"></i>
              </button>
          </div>
      )}
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);
