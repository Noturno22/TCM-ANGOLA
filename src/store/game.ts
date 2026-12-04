/**
 * Store de jogo — gere a partida atual (offline).
 * Usa o motor puro (@tira/engine) e a IA (@tira/ai).
 */
import { create } from 'zustand';
import {
  applyMove,
  createGame,
  getLegalMoves,
  getThreats,
  isGameOver,
  type GameState,
  type Move,
  type PlayerId,
  type Square,
} from '@tira/engine';
import { chooseMove, type Difficulty } from '@tira/ai';
import { useProfile, type MatchRecord } from './profile';
import { playSound, setMusicState, type MusicState } from '@/lib/sound';

export type GameMode = 'pvp' | 'pve' | 'cvc' | 'practice';

export interface GameEndResult {
  deltas: { xp: number; elo: number; coins: number };
  leveledUp: boolean;
  unlockedAchievements: { icon: string; title: string }[];
}

interface GameStore {
  state: GameState;
  mode: GameMode;
  difficulty: Difficulty;
  humanSide: PlayerId; // em pve, que lado o humano controla
  /** Tempo por turno em segundos (45 = normal, 15 = rápido, 0 = sem relógio) */
  timePerTurn: number;
  selectedSquare: Square | null;
  validTargets: Square[];
  lastMove: Move | null;
  winner: PlayerId | null;
  winningLine: readonly number[] | null;
  isAiThinking: boolean;
  startTime: number;
  moveCount: number;
  /** Histórico de estados para replay/undo dentro da partida */
  stateHistory: GameState[];
  /** Ameaças ativas do adversário (para modo tutorial) */
  currentThreats: ReturnType<typeof getThreats>;
  showThreats: boolean;
  lastResult: GameEndResult | null;

  startGame: (opts: {
    mode: GameMode;
    difficulty?: Difficulty;
    humanSide?: PlayerId;
    showThreats?: boolean;
    timePerTurn?: number;
  }) => void;
  selectSquare: (sq: Square) => void;
  attemptMove: (to: Square) => void;
  resign: () => void;
  forfeit: (loser: PlayerId) => void;
  restart: () => void;
  undo: () => void;
  toggleThreats: () => void;
  aiMove: () => void;
  stopGame: () => void;
}

const emptyThreats: ReturnType<typeof getThreats> = [];

const aiTimers: ReturnType<typeof setTimeout>[] = [];

function scheduleAiMove(delay: number, run: () => void): void {
  aiTimers.push(setTimeout(run, delay));
}

function cancelAiTimers(): void {
  for (const id of aiTimers) clearTimeout(id);
  aiTimers.length = 0;
}

export const useGame = create<GameStore>((set, get) => ({
  state: createGame(),
  mode: 'pve',
  difficulty: 'medium',
  humanSide: 'P1',
  timePerTurn: 45,
  selectedSquare: null,
  validTargets: [],
  lastMove: null,
  winner: null,
  winningLine: null,
  isAiThinking: false,
  startTime: 0,
  moveCount: 0,
  stateHistory: [],
  currentThreats: emptyThreats,
  showThreats: false,
  lastResult: null,

  startGame: ({ mode, difficulty = 'medium', humanSide = 'P1', showThreats = false, timePerTurn = 45 }) => {
    cancelAiTimers();
    const state = createGame();
    set({
      state,
      mode,
      difficulty,
      humanSide,
      timePerTurn,
      selectedSquare: null,
      validTargets: [],
      lastMove: null,
      winner: null,
      winningLine: null,
      isAiThinking: false,
      startTime: Date.now(),
      moveCount: 0,
      stateHistory: [state],
      currentThreats: getThreats(state, state.currentPlayer === 'P1' ? 'P2' : 'P1'),
      showThreats,
      lastResult: null,
    });
    playSound('start');
    setMusicState('match');
    // Se a IA joga primeiro (cvc, ou pve com humanSide=P2)
    if (mode === 'cvc' || ((mode === 'pve' || mode === 'practice') && humanSide === 'P2')) {
      scheduleAiMove(500, () => get().aiMove());
    }
  },

  selectSquare: (sq) => {
    const { state, mode } = get();
    // Só permite selecionar em modo humano
    if (mode === 'cvc') return;
    if (mode === 'pve' || mode === 'practice') {
      const settings = get();
      if (state.currentPlayer !== settings.humanSide) return;
    }
    if (isGameOver(state)) return;
    const piece = state.board[sq - 1];
    if (piece !== state.currentPlayer) return;
    const legalMoves = getLegalMoves(state, state.currentPlayer);
    const targets = legalMoves
      .filter((m) => m.from === sq)
      .map((m) => m.to);
    set({ selectedSquare: sq, validTargets: targets });
    playSound('select');
  },

  attemptMove: (to) => {
    const { state, selectedSquare, mode } = get();
    if (!selectedSquare) return;
    if (mode === 'cvc') return;
    if (mode === 'pve' || mode === 'practice') {
      const g = get();
      if (state.currentPlayer !== g.humanSide) return;
    }
    if (isGameOver(state)) return;
    const move: Move = { from: selectedSquare, to };
    try {
      const { state: newState } = applyMove(state, move);
      const threats = newState.winner
        ? emptyThreats
        : getThreats(newState, newState.currentPlayer === 'P1' ? 'P2' : 'P1');
      set({
        state: newState,
        selectedSquare: null,
        validTargets: [],
        lastMove: move,
        moveCount: newState.moveCount,
        winner: newState.winner,
        winningLine: newState.winningLine,
        stateHistory: [...get().stateHistory, newState],
        currentThreats: threats,
      });
      playSound('move');
      setMusicState('move');
      if (isGameOver(newState)) {
        if (newState.winner) {
          playSound('win');
          setMusicState(endMusicStateFor(newState.winner, mode, get().humanSide));
        } else {
          playSound('draw');
          setMusicState('idle');
        }
        recordCurrentMatch(get(), newState);
      } else if (threats.length > 0) {
        playSound('threat');
      }
      // Se o jogo continua e é a vez da IA
      if (!isGameOver(newState)) {
        const g = get();
        if (g.mode === 'cvc') {
          scheduleAiMove(400, () => g.aiMove());
          return;
        }
        if (g.mode === 'pve') {
          if (newState.currentPlayer !== g.humanSide) {
            set({ isAiThinking: true });
            scheduleAiMove(500 + Math.random() * 400, () => g.aiMove());
          }
        }
        if (g.mode === 'practice') {
          if (newState.currentPlayer !== g.humanSide) {
            set({ isAiThinking: true });
            scheduleAiMove(500 + Math.random() * 400, () => g.aiMove());
          }
        }
      }
    } catch (e) {
      playSound('error');
      console.warn('Movimento inválido:', e);
    }
  },

  aiMove: () => {
    const { state, mode, difficulty, humanSide } = get();
    if (isGameOver(state)) {
      set({ isAiThinking: false });
      return;
    }
    // Determinar se é a vez da IA
    const aiTurn =
      mode === 'cvc' ||
      ((mode === 'pve' || mode === 'practice') && state.currentPlayer !== humanSide);
    if (!aiTurn) {
      set({ isAiThinking: false });
      return;
    }
    const seed = (Date.now() + state.moveCount * 7919) | 0;
    const move = chooseMove(state, difficulty, seed);
    if (!move) {
      set({ isAiThinking: false });
      return;
    }
    const { state: newState } = applyMove(state, move);
    const threats = newState.winner
      ? emptyThreats
      : getThreats(newState, newState.currentPlayer === 'P1' ? 'P2' : 'P1');
    set({
      state: newState,
      selectedSquare: null,
      validTargets: [],
      lastMove: move,
      moveCount: newState.moveCount,
      winner: newState.winner,
      winningLine: newState.winningLine,
      isAiThinking: false,
      stateHistory: [...get().stateHistory, newState],
      currentThreats: threats,
    });
    playSound('move');
    setMusicState('move');
    if (isGameOver(newState)) {
      if (newState.winner) {
        playSound('win');
        setMusicState(endMusicStateFor(newState.winner, mode, humanSide));
      } else {
        playSound('draw');
        setMusicState('idle');
      }
      recordCurrentMatch(get(), newState);
    } else if (threats.length > 0) {
      playSound('threat');
    }
    if (!isGameOver(newState)) {
      if (mode === 'cvc') {
        scheduleAiMove(500, () => get().aiMove());
      } else if ((mode === 'pve' || mode === 'practice') && newState.currentPlayer !== humanSide) {
        set({ isAiThinking: true });
        scheduleAiMove(500 + Math.random() * 400, () => get().aiMove());
      }
    }
  },

  resign: () => {
    const { state, humanSide } = get();
    if (isGameOver(state)) return;
    cancelAiTimers();
    // O humano desiste → adversário ganha
    const winner: PlayerId = humanSide === 'P1' ? 'P2' : 'P1';
    const newState: GameState = {
      ...state,
      status: winner === 'P1' ? 'WIN_P1' : 'WIN_P2',
      winner,
      winningLine: null,
    };
    set({ state: newState, winner, isAiThinking: false });
    setMusicState('loss');
    recordCurrentMatch(get(), newState, 'RESIGN');
  },

  forfeit: (loser) => {
    const { state, mode, humanSide } = get();
    if (isGameOver(state)) return;
    cancelAiTimers();
    const winner: PlayerId = loser === 'P1' ? 'P2' : 'P1';
    const newState: GameState = {
      ...state,
      status: winner === 'P1' ? 'WIN_P1' : 'WIN_P2',
      winner,
      winningLine: null,
    };
    set({ state: newState, winner, isAiThinking: false, selectedSquare: null, validTargets: [] });
    setMusicState(endMusicStateFor(winner, mode, humanSide));
    recordCurrentMatch(get(), newState, 'FORFEIT');
  },

  restart: () => {
    const { mode, difficulty, humanSide, showThreats, timePerTurn } = get();
    get().startGame({ mode, difficulty, humanSide, showThreats, timePerTurn });
  },

  undo: () => {
    const { stateHistory, mode } = get();
    // Undo só em pvp, pve ou practice (desfaz 2 plies: humano + IA)
    if (mode === 'cvc') return;
    if (stateHistory.length < 2) return;
    cancelAiTimers();
    // Em modo Treino Livre, undo desfaz 1 ply de cada vez (controlo total)
    const steps = mode === 'practice'
      ? 1
      : mode === 'pve' && stateHistory.length >= 3 ? 2 : 1;
    const newHistory = stateHistory.slice(0, stateHistory.length - steps);
    const restored = newHistory[newHistory.length - 1];
    set({
      state: restored,
      stateHistory: newHistory,
      selectedSquare: null,
      validTargets: [],
      lastMove: restored.history.length > 0 ? restored.history[restored.history.length - 1] : null,
      winner: restored.winner,
      winningLine: restored.winningLine,
      isAiThinking: false,
      moveCount: restored.moveCount,
    });
  },

  toggleThreats: () => set((s) => ({ showThreats: !s.showThreats })),

  stopGame: () => {
    cancelAiTimers();
    set({ isAiThinking: false, selectedSquare: null, validTargets: [] });
    setMusicState('idle');
  },
}));

/**
 * Estado musical de fim de jogo pela perspetiva do humano.
 * - pve/practice: 'win' se humanSide venceu, 'loss' caso contrário.
 * - pvp: o vencedor é sempre um humano local → 'win'.
 * - cvc: sem jogador humano determinável → 'win' (espetáculo, sem derrota pessoal).
 */
function endMusicStateFor(winner: PlayerId, mode: GameMode, humanSide: PlayerId): MusicState {
  if (mode === 'pve' || mode === 'practice') {
    return winner === humanSide ? 'win' : 'loss';
  }
  return 'win';
}

/** Regista a partida no perfil e captura delta de recompensas. */
function recordCurrentMatch(
  store: GameStore,
  finalState: GameState,
  reason?: MatchRecord['reason'],
) {
  const { mode, difficulty, humanSide, startTime } = store;
  if (mode === 'practice') {
    useGame.setState({ lastResult: null });
    return;
  }
  const profile = useProfile.getState();
  const before = {
    xp: profile.xp,
    level: profile.level,
    elo: profile.elo,
    coins: profile.coins,
    unlocked: new Set(profile.achievements.filter((a) => a.unlockedAt).map((a) => a.id)),
  };
  const opponent =
    mode === 'pve'
      ? `IA ${difficulty === 'easy' ? 'Fácil' : difficulty === 'medium' ? 'Média' : difficulty === 'hard' ? 'Difícil' : 'Perfeita'}`
      : mode === 'cvc'
        ? `IA vs IA`
        : 'Jogador 2';
  profile.recordMatch({
    mode,
    difficulty,
    result: finalState.winner ?? 'DRAW',
    playerSide: mode === 'cvc' ? undefined : humanSide,
    opponent,
    moves: [...finalState.history],
    moveCount: finalState.moveCount,
    durationSec: Math.round((Date.now() - startTime) / 1000),
    reason: reason ?? (finalState.status === 'DRAW' ? 'REPETITION' : 'LINE'),
  });
  const after = useProfile.getState();
  useGame.setState({
    lastResult: {
      deltas: {
        xp: after.xp - before.xp,
        elo: after.elo - before.elo,
        coins: after.coins - before.coins,
      },
      leveledUp: after.level > before.level,
      unlockedAchievements: after.achievements
        .filter((a) => a.unlockedAt && !before.unlocked.has(a.id))
        .map((a) => ({ icon: a.icon, title: a.title })),
    },
  });
}
