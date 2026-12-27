export type GameGenre = 'Arcade' | 'Mashups' | 'Action' | 'Puzzle' | 'Strategy';

export type NavSection = 'studio' | 'explore' | 'mashups' | 'wallet' | 'library';

export interface GameItem {
  id: string;
  title: string;
  tagline: string;
  genre: GameGenre;
  author: string;
  plays: number;
  likes: number;
  controls: string;
  howToPlay: string;
  paletteAccent: string;
  coverImage?: string;
  proceduralCover?: 'orbit' | 'glass' | 'prism' | 'generated';
  mashupSources?: [string, string];
  versionLabel: string;
  createdAt: string;
  promptUsed?: string;
  isUserCreated?: boolean;
  isPublished?: boolean;
  playReward: number;
  html: string;
}

export type CashTxKind = 'earned' | 'spent' | 'minted' | 'daily' | 'refund';

export interface CashTransaction {
  id: string;
  kind: CashTxKind;
  label: string;
  amount: number; // positive for credit, negative for debit
  timestamp: string;
}

export interface WalletState {
  balance: number;
  lastDailyClaim: string | null;
  claimedPlayRewards: string[];
  transactions: CashTransaction[];
}

export interface CoinSpec {
  value: number;
  name: string;
  metalLabel: string;
  ringGradient: string;
  tintOverlay: string;
  rimColor: string;
}

export interface BanknoteSpec {
  value: number;
  code: string;
  name: string;
  serial: string;
  tierLabel: string;
  accentGradient: string;
  foilColor: string;
  borderColor: string;
}

export interface WebGameResult {
  title: string;
  genre: string;
  platforms: string;
  developer: string;
  year: string;
  description: string;
  remixPrompt: string;
}

export interface WebSearchSource {
  url: string;
  title: string;
}

export interface WebGameSearchResponse {
  query: string;
  summary: string;
  results: WebGameResult[];
  sources: WebSearchSource[];
}

