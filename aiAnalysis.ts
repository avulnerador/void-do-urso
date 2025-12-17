
export const getAnalysisPrompt = (jsonString: string, language: string) => `
    Act as a Daggerheart master strategist.
    
    Analyze the monster JSON below and write a **Tactical Analysis** in **${language}**.

    **STRICT FORMATTING RULES:**
    1. Do NOT use slashes (/) to start lines.
    2. Do NOT write long paragraphs. Be concise.
    3. Use EXACTLY the structure below.
    
    **TEMPLATE (Follow this exactly):**

    ## ${language === 'pt-BR' ? 'Comportamento' : language === 'es-ES' ? 'Comportamiento' : 'Behavior'}
    (2-3 sentences on how it starts combat.)

    ## ${language === 'pt-BR' ? 'Sinergia' : language === 'es-ES' ? 'Sinergia' : 'Synergy'}
    (1 sentence on allies it works well with.)

    ## ${language === 'pt-BR' ? 'Fraqueza' : language === 'es-ES' ? 'Debilidad' : 'Weakness'}
    (1 sentence on what counters it.)

    ## ${language === 'pt-BR' ? 'Dica do Mestre' : language === 'es-ES' ? 'Consejo del GM' : 'GM Tips'}
    (A single, useful tip for running this monster.)

    JSON: ${jsonString}
`;

export const getTranslationPrompt = (jsonString: string, language: string) => `
    You are a professional RPG Translator for Daggerheart. 
    Translate the JSON content below to **${language}**.

    **CRITICAL SECURITY RULES:**
    1. **PRESERVE IDs:** The \`_id\` fields MUST remain exactly the same.
    2. **DO NOT DELETE ITEMS:** Return exactly the same number of items.
    3. **KEYS:** Do NOT translate JSON keys (like "system", "description", "name"). Only translate the VALUES.
    4. **SCOPE:**
       - Translate: Item Names, Descriptions, Biography, Motives, Analysis, Experiences.
       - Keep Original: Damage formulas (e.g. "2d6+2"), Ranges ("melee", "far"), Types ("action", "physical").

    Input JSON: ${jsonString}
`;
