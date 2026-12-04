/**
 * Store de navegação da app — como só há uma rota `/`,
 * a navegação entre ecrãs faz-se por estado.
 */
import { create } from 'zustand';

export type Screen =
  | 'splash'
  | 'welcome'
  | 'auth'
  | 'home'
  | 'offline-select'
  | 'game'
  | 'tutorial'
  | 'how-to-play'
  | 'about'
  | 'profile'
  | 'rankings'
  | 'settings'
  | 'rooms'
  | 'room-region'
  | 'friends'
  | 'notifications'
  | 'wallet'
  | 'deposit'
  | 'admin'
  | 'shop'
  | 'replay'
  | 'achievements'
  | 'challenge'
  | 'stats'
  | 'share'
  | 'import-match'
  | 'practice'
  | 'lightning'
  | 'watch'
  | 'campaign'
  | 'campaign-play'
  | 'tournament'
  | 'tournament-play'
  | 'match';

interface AppState {
  screen: Screen;
  history: Screen[];
  /** Dados para o ecrã de replay (partida selecionada do histórico) */
  replayMatchId: string | null;
  /** Código de partida partilhada para importar */
  shareCode: string | null;
  regionId: string | null;
  /** ID do nível de campanha a jogar */
  campaignLevelId: number | null;
  /** ID da partida de torneio atual */
  tournamentMatchId: string | null;
  /** Aba inicial do ecrã de depósitos (`deposit` ou `withdraw`). */
  depositTab: 'deposit' | 'withdraw';

  navigate: (screen: Screen) => void;
  openRegion: (id: string) => void;
  back: () => void;
  canGoBack: () => boolean;
  setReplayMatchId: (id: string | null) => void;
  setShareCode: (code: string | null) => void;
  setCampaignLevelId: (id: number | null) => void;
  setTournamentMatchId: (id: string | null) => void;
  setDepositTab: (tab: 'deposit' | 'withdraw') => void;
}

export const useApp = create<AppState>((set, get) => ({
  screen: 'splash',
  history: [],
  regionId: null,
  replayMatchId: null,
  shareCode: null,
  campaignLevelId: null,
  tournamentMatchId: null,
  depositTab: 'deposit',

  navigate: (screen) =>
    set((s) => ({
      screen,
      history: [...s.history, s.screen],
    })),

  openRegion: (id) =>
    set((s) => ({
      regionId: id,
      screen: 'room-region',
      history: [...s.history, s.screen],
    })),

  back: () => {
    const { history } = get();
    if (history.length === 0) {
      set({ screen: 'home' });
      return;
    }
    const prev = history[history.length - 1];
    set({
      screen: prev,
      history: history.slice(0, -1),
    });
  },

  canGoBack: () => get().history.length > 0,

  setReplayMatchId: (id) => set({ replayMatchId: id }),
  setShareCode: (code) => set({ shareCode: code }),
  setCampaignLevelId: (id) => set({ campaignLevelId: id }),
  setTournamentMatchId: (id) => set({ tournamentMatchId: id }),
  setDepositTab: (tab) => set({ depositTab: tab }),
}));
