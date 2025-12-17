
export type Language = 'pt-BR' | 'en-US' | 'es-ES';

export interface MonsterData {
  id: string;
  name: string;
  tier: string;
  htmlContent: string;
  foundryJson: any;
  analysis: string;
  timestamp: number;
  isImported?: boolean;
}

export interface ThemeConfig {
  // Card Colors
  cardBgStart: string;
  cardBgEnd: string;
  cardBorder: string;
  cardTextHeader: string;
  cardTextMain: string;
  cardAccent: string; // Gold default
  
  // Specific Stats Colors
  cardValDiff: string;
  cardValHp: string;
  cardValStress: string;
  cardValThreshMajor: string; // NEW
  cardValThreshSevere: string; // NEW
  cardValDamage: string;      // NEW
  
  // Card Fonts
  fontHeader: string;
  fontBody: string;

  // UI Colors
  uiBgMain: string;
  uiBgSidebar: string;
  uiTextPrimary: string;
  uiAccent: string;
}

export interface AppState {
  apiKey: string;
  view: "generator" | "library" | "settings";
  monsters: MonsterData[];
  currentMonster: MonsterData | null;
  loading: boolean;
  error: string | null;
  theme: ThemeConfig;
  language: Language;
}
