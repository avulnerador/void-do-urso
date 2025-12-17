
import { Language } from "./types";

export const translations = {
    'pt-BR': {
        appTitle: "VOID do Urso",
        appSubtitle: "Gere monstros de Daggerheart em segundos",
        
        // Sidebar
        apiKeyLabel: "Google API Key",
        apiKeyPlaceholder: "Cole sua Gemini API Key",
        apiKeySave: "Salvar",
        apiKeySuccess: "✅ Chave inserida. Clique em Salvar para validar.",
        apiKeyError: "Insira uma chave válida para habilitar a geração.",
        
        importTitle: "Importar (Foundry)",
        importBtnFile: "Carregar Arquivo JSON",
        importOr: "Ou cole abaixo",
        importPlaceholder: "Cole o conteúdo do JSON aqui...",
        importBtnText: "Importar Texto",
        
        generateTitle: "Gerar Novo",
        labelName: "Nome",
        placeholderName: "Ex: O Devorador de Sombras",
        labelTier: "Tier (Nível)",
        labelEnvironment: "Ambiente",
        labelRole: "Função",
        labelDesc: "Descrição / Inspiração",
        placeholderDesc: "Um lobo feito de fumaça e presas de vidro...",
        btnGenerate: "Gerar Monstro",
        btnGenerating: "Gerando...",
        btnReset: "Limpar Tudo (Reset)",

        // Header
        navGenerator: "Gerador",
        navLibrary: "Biblioteca",
        navSettings: "Personalizar",
        
        // Main View
        emptyStateTitle: "Configure o monstro na esquerda e clique em Gerar.",
        emptyStateSubtitle: "Ou use a opção Importar no menu lateral.",
        loadingTitle: "Invocando criatura do Void...",
        processingTitle: "Processando...",
        
        cardTitle: "Ficha de Monstro (Editável)",
        btnTranslate: "Traduzir Ficha",
        btnTranslating: "Traduzindo...",
        btnSave: "Salvar",
        
        exportTitle: "Exportar",
        btnImage: "Salvar PNG",
        btnJson: "Salvar JSON (Foundry)",
        
        analysisTitle: "Análise Tática",
        btnAnalysis: "Gerar Tática",
        
        // Library
        libraryTitle: "Monstros Salvos",
        libraryEmpty: "Nenhum monstro salvo ainda.",
        btnLoad: "Carregar Ficha",
        
        // Settings
        settingsTitle: "Personalização",
        settingsSubtitle: "Ajuste as cores da ficha e da interface.",
        btnDefault: "Resetar Padrão",
        sectionCard: "Estilo da Ficha",
        sectionUI: "Interface do App",
        groupBg: "Fundo & Borda",
        groupText: "Texto & Detalhes",
        groupNumbers: "Valores Numéricos",
        groupDamage: "Dano & Limiares",
        groupFonts: "Tipografia",
        infoAutoSave: "As alterações são salvas automaticamente no seu navegador.",
        
        // Settings Labels
        settingsLabelStart: "Gradiente Inicial",
        settingsLabelEnd: "Gradiente Final",
        settingsLabelBorder: "Cor da Borda",
        settingsLabelTextHeader: "Texto do Título",
        settingsLabelTextBody: "Texto Principal",
        settingsLabelAccent: "Destaque/Ouro",
        settingsLabelDiff: "Dificuldade (Azul)",
        settingsLabelHp: "PV (Verde)",
        settingsLabelStress: "Estresse (Rosa)",
        settingsLabelThreshMajor: "Limiar Maior (Âmbar)",
        settingsLabelThreshSevere: "Limiar Grave (Vermelho)",
        settingsLabelDamage: "Valor de Dano (Vermelho Claro)",
        settingsLabelBgMain: "Fundo Principal",
        settingsLabelBgSidebar: "Fundo da Barra",
        settingsLabelTextPrimary: "Texto Primário",
        settingsLabelUiAccent: "Cor de Destaque UI",

        // Options
        tiers: ["Tier 1", "Tier 2", "Tier 3", "Tier 4"],
        environments: ["Floresta", "Montanha", "Pântano", "Urbano", "Masmorra", "Plano Etéreo", "Deserto", "Ruínas Antigas", "Caverna de Gelo", "Vulcão"],
        roles: ["Minion (Horda)", "Standard (Padrão)", "Elite", "Leader (Líder)", "Solo (Boss)"],

        // Tutorial
        tutorialTitle: "Como usar o VOID do Urso",
        tutorialContent: `
> **⚠️ AVISO IMPORTANTE:** Estas fichas são geradas por Inteligência Artificial. Elas podem conter erros matemáticos ou alucinações de regras. Sempre revise a ficha antes de usar em sua mesa. Use como uma base criativa, não como regra absoluta.

### 1. Configuração Inicial
Para usar o gerador, você precisa de uma **Google Gemini API Key** (gratuita).
1. Obtenha sua chave no [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Cole no campo lateral esquerdo e clique em **Salvar**.

### 2. Criando um Monstro
1. Preencha o **Nome**, **Tier**, **Ambiente** e **Função**.
2. No campo **Descrição**, seja criativo! Você pode descrever a aparência, habilidades específicas ou apenas uma "vibe".
3. Clique em **Gerar Monstro**. A IA criará a ficha, estatísticas e ataques baseados nas regras oficiais da v1.5.

### 3. Editando e Traduzindo
*   **Edição:** A ficha gerada é editável! Clique em qualquer texto para mudar descrições ou números.
*   **Tradução:** Se gerou em outro idioma, clique em **Traduzir Ficha** para converter tudo (incluindo a análise tática) para o idioma atual do sistema.

### 4. Integração com Foundry VTT
Este app gera um arquivo JSON compatível com o sistema Daggerheart no Foundry VTT.

*   **Levar para o Foundry:**
    1. Baixe o arquivo JSON clicando em **Salvar JSON (Foundry)**.
    2. No Foundry, crie um novo Ator (Tipo NPC ou Adversário).
    3. Na lista de atores, clique com o **Botão Direito** no novo ator criado.
    4. Escolha **Importar Dados** (Import Data) e selecione o arquivo JSON.

*   **Trazer do Foundry para cá:**
    1. No Foundry, clique com o **Botão Direito** em um NPC existente.
    2. Escolha **Exportar Dados** (Export Data) e salve o JSON.
    3. Aqui no app, vá na barra lateral esquerda em **Importar (Foundry)**.
    4. Carregue o arquivo ou cole o texto. Você pode editar, traduzir e depois exportar de volta para o Foundry!

### 5. Personalização
Na aba **Personalizar**, você pode mudar todas as cores da ficha e da interface para combinar com sua campanha.
        `
    },
    'en-US': {
        appTitle: "VOID do Urso",
        appSubtitle: "Generate Daggerheart monsters in seconds",
        
        apiKeyLabel: "Google API Key",
        apiKeyPlaceholder: "Paste your Gemini API Key",
        apiKeySave: "Save",
        apiKeySuccess: "✅ Key inserted. Click Save to validate.",
        apiKeyError: "Insert a valid key to enable generation.",
        
        importTitle: "Import (Foundry)",
        importBtnFile: "Load JSON File",
        importOr: "Or paste below",
        importPlaceholder: "Paste JSON content here...",
        importBtnText: "Import Text",
        
        generateTitle: "Generate New",
        labelName: "Name",
        placeholderName: "Ex: The Shadow Devourer",
        labelTier: "Tier (Level)",
        labelEnvironment: "Environment",
        labelRole: "Role",
        labelDesc: "Description / Inspiration",
        placeholderDesc: "A wolf made of smoke and glass fangs...",
        btnGenerate: "Generate Monster",
        btnGenerating: "Generating...",
        btnReset: "Clear All (Reset)",

        navGenerator: "Generator",
        navLibrary: "Library",
        navSettings: "Customize",
        
        emptyStateTitle: "Configure the monster on the left and click Generate.",
        emptyStateSubtitle: "Or use the Import option in the sidebar.",
        loadingTitle: "Summoning creature from the Void...",
        processingTitle: "Processing...",
        
        cardTitle: "Monster Sheet (Editable)",
        btnTranslate: "Translate Sheet",
        btnTranslating: "Translating...",
        btnSave: "Save",
        
        exportTitle: "Export",
        btnImage: "Save PNG",
        btnJson: "Save JSON (Foundry)",
        
        analysisTitle: "Tactical Analysis",
        btnAnalysis: "Generate Tactics",
        
        libraryTitle: "Saved Monsters",
        libraryEmpty: "No monsters saved yet.",
        btnLoad: "Load Sheet",
        
        settingsTitle: "Customization",
        settingsSubtitle: "Adjust card colors and interface theme.",
        btnDefault: "Reset Default",
        sectionCard: "Card Style",
        sectionUI: "App Interface",
        groupBg: "Background & Border",
        groupText: "Text & Details",
        groupNumbers: "Numeric Values",
        groupDamage: "Damage & Thresholds",
        groupFonts: "Typography",
        infoAutoSave: "Changes are saved automatically in your browser.",

        // Settings Labels
        settingsLabelStart: "Start Gradient",
        settingsLabelEnd: "End Gradient",
        settingsLabelBorder: "Border Color",
        settingsLabelTextHeader: "Header Text",
        settingsLabelTextBody: "Body Text",
        settingsLabelAccent: "Accent/Gold",
        settingsLabelDiff: "Difficulty (Blue)",
        settingsLabelHp: "HP (Green)",
        settingsLabelStress: "Stress (Pink)",
        settingsLabelThreshMajor: "Threshold Major (Amber)",
        settingsLabelThreshSevere: "Threshold Severe (Red)",
        settingsLabelDamage: "Damage Value (Light Red)",
        settingsLabelBgMain: "Main Background",
        settingsLabelBgSidebar: "Sidebar Background",
        settingsLabelTextPrimary: "Primary Text",
        settingsLabelUiAccent: "UI Accent Color",

        tiers: ["Tier 1", "Tier 2", "Tier 3", "Tier 4"],
        environments: ["Forest", "Mountain", "Swamp", "Urban", "Dungeon", "Ethereal Plane", "Desert", "Ancient Ruins", "Ice Cave", "Volcano"],
        roles: ["Minion (Horde)", "Standard", "Elite", "Leader", "Solo (Boss)"],

        tutorialTitle: "How to use VOID do Urso",
        tutorialContent: `
> **⚠️ IMPORTANT WARNING:** These sheets are generated by Artificial Intelligence. They may contain math errors or rule hallucinations. Always review the sheet before using it in your game. Use it as a creative base, not absolute rule.

### 1. Initial Setup
To use the generator, you need a **Google Gemini API Key** (free).
1. Get your key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Paste it in the left sidebar and click **Save**.

### 2. Creating a Monster
1. Fill in **Name**, **Tier**, **Environment**, and **Role**.
2. In the **Description** field, be creative! Describe appearance, abilities, or just a "vibe".
3. Click **Generate Monster**. AI will create the stats and attacks based on v1.5 official rules.

### 3. Editing & Translating
*   **Editing:** The sheet is editable! Click any text to change descriptions or numbers.
*   **Translation:** Click **Translate Sheet** to convert everything (including tactics) to the currently selected system language.

### 4. Foundry VTT Integration
This app generates a JSON file compatible with the Daggerheart system in Foundry VTT.

*   **Export to Foundry:**
    1. Download the JSON file by clicking **Save JSON (Foundry)**.
    2. In Foundry, create a new Actor (NPC or Adversary type).
    3. In the sidebar list, **Right Click** the new actor.
    4. Choose **Import Data** and select the JSON file.

*   **Import from Foundry:**
    1. In Foundry, **Right Click** an existing NPC.
    2. Choose **Export Data** and save the JSON.
    3. Here in the app, go to the left sidebar **Import (Foundry)**.
    4. Load the file or paste the text. You can edit, translate, and then export back to Foundry!

### 5. Customization
In the **Customize** tab, you can change all card and interface colors to match your campaign style.
        `
    },
    'es-ES': {
        appTitle: "VOID do Urso",
        appSubtitle: "Genera monstruos de Daggerheart en segundos",
        
        apiKeyLabel: "Google API Key",
        apiKeyPlaceholder: "Pega tu Gemini API Key",
        apiKeySave: "Guardar",
        apiKeySuccess: "✅ Clave insertada. Clic en Guardar para validar.",
        apiKeyError: "Inserta una clave válida para habilitar la generación.",
        
        importTitle: "Importar (Foundry)",
        importBtnFile: "Cargar Archivo JSON",
        importOr: "O pega abajo",
        importPlaceholder: "Pega el contenido JSON aquí...",
        importBtnText: "Importar Texto",
        
        generateTitle: "Generar Nuevo",
        labelName: "Nombre",
        placeholderName: "Ej: El Devorador de Sombras",
        labelTier: "Tier (Nivel)",
        labelEnvironment: "Ambiente",
        labelRole: "Rol",
        labelDesc: "Descripción / Inspiración",
        placeholderDesc: "Un lobo hecho de humo y colmillos de vidrio...",
        btnGenerate: "Generar Monstruo",
        btnGenerating: "Generando...",
        btnReset: "Borrar Todo (Reset)",

        navGenerator: "Generador",
        navLibrary: "Biblioteca",
        navSettings: "Personalizar",
        
        emptyStateTitle: "Configura el monstruo a la izquierda y haz clic en Generar.",
        emptyStateSubtitle: "O usa la opción Importar en el menú lateral.",
        loadingTitle: "Invocando criatura del Void...",
        processingTitle: "Procesando...",
        
        cardTitle: "Ficha de Monstruo (Editable)",
        btnTranslate: "Traducir Ficha",
        btnTranslating: "Traduciendo...",
        btnSave: "Guardar",
        
        exportTitle: "Exportar",
        btnImage: "Guardar PNG",
        btnJson: "Guardar JSON (Foundry)",
        
        analysisTitle: "Análisis Táctico",
        btnAnalysis: "Generar Táctica",
        
        libraryTitle: "Monstruos Guardados",
        libraryEmpty: "Ningún monstruo guardado aún.",
        btnLoad: "Cargar Ficha",
        
        settingsTitle: "Personalización",
        settingsSubtitle: "Ajusta los colores de la ficha y la interfaz.",
        btnDefault: "Restaurar Predeterminado",
        sectionCard: "Estilo de la Ficha",
        sectionUI: "Interfaz de la App",
        groupBg: "Fondo y Borde",
        groupText: "Texto y Detalles",
        groupNumbers: "Valores Numéricos",
        groupDamage: "Daño y Umbrales",
        groupFonts: "Tipografía",
        infoAutoSave: "Los cambios se guardan automáticamente en tu navegador.",

        // Settings Labels
        settingsLabelStart: "Gradiente Inicial",
        settingsLabelEnd: "Gradiente Final",
        settingsLabelBorder: "Color del Borde",
        settingsLabelTextHeader: "Texto del Título",
        settingsLabelTextBody: "Texto Principal",
        settingsLabelAccent: "Acento/Oro",
        settingsLabelDiff: "Dificultad (Azul)",
        settingsLabelHp: "PV (Verde)",
        settingsLabelStress: "Estrés (Rosa)",
        settingsLabelThreshMajor: "Umbral Mayor (Ámbar)",
        settingsLabelThreshSevere: "Umbral Grave (Rojo)",
        settingsLabelDamage: "Valor de Daño (Rojo Claro)",
        settingsLabelBgMain: "Fondo Principal",
        settingsLabelBgSidebar: "Fondo Barra Lateral",
        settingsLabelTextPrimary: "Texto Primario",
        settingsLabelUiAccent: "Color Acento UI",

        tiers: ["Tier 1", "Tier 2", "Tier 3", "Tier 4"],
        environments: ["Bosque", "Montaña", "Pantano", "Urbano", "Mazmorra", "Plano Etéreo", "Desierto", "Ruinas Antiguas", "Cueva de Hielo", "Volcán"],
        roles: ["Minion (Horda)", "Standard (Estándar)", "Elite", "Leader (Líder)", "Solo (Jefe)"],

        tutorialTitle: "Cómo usar VOID do Urso",
        tutorialContent: `
> **⚠️ AVISO IMPORTANTE:** Estas fichas son generadas por Inteligencia Artificial. Pueden contener errores matemáticos o alucinaciones de reglas. Revisa siempre la ficha antes de usarla en tu mesa. Úsala como base creativa, no como regla absoluta.

### 1. Configuración Inicial
Para usar el generador, necesitas una **Google Gemini API Key** (gratuita).
1. Obtén tu clave en [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Pégala en la barra lateral izquierda y haz clic en **Guardar**.

### 2. Creando un Monstruo
1. Completa **Nombre**, **Tier**, **Ambiente** y **Rol**.
2. En el campo **Descripción**, ¡sé creativo! Describe apariencia o habilidades.
3. Haz clic en **Generar Monstruo**. La IA creará la ficha basada en las reglas oficiales v1.5.

### 3. Editando y Traduciendo
*   **Edición:** ¡La ficha es editable! Haz clic en cualquier texto para cambiarlo.
*   **Traducción:** Haz clic en **Traducir Ficha** para convertir todo (incluyendo tácticas) al idioma actual del sistema.

### 4. Integración con Foundry VTT
Esta app genera un archivo JSON compatible con el sistema Daggerheart en Foundry VTT.

*   **Exportar a Foundry:**
    1. Descarga el archivo JSON haciendo clic en **Guardar JSON (Foundry)**.
    2. En Foundry, crea un nuevo Actor (tipo NPC o Adversario).
    3. En la lista de actores, haz **Clic Derecho** en el nuevo actor.
    4. Elige **Importar Datos** (Import Data) y selecciona el archivo JSON.

*   **Importar desde Foundry:**
    1. En Foundry, haz **Clic Derecho** en un NPC existente.
    2. Elige **Exportar Datos** (Export Data) y guarda el JSON.
    3. Aquí en la app, ve a la barra lateral izquierda **Importar (Foundry)**.
    4. Carga el archivo o pega el texto. ¡Puedes editar, traducir y luego exportar de nuevo a Foundry!

### 5. Personalización
En la pestaña **Personalizar**, puedes cambiar todos los colores de la ficha y la interfaz.
        `
    }
};
