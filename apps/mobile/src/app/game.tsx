/**
 * Game — ecrã de partida offline (PvP / PvE / CvC / Treino Livre) com
 * estética de arena neon, espelhando `src/components/screens/GameScreen.tsx`
 * da web: ArenaBackground SVG, avatares robot, cartões de jogador com glow,
 * banner hexagonal, chips neon e overlay de vitória com confetti/raios.
 *
 * Regras sempre via @tira/engine (Board só visualiza o GameState).
 */
import * as Haptics from 'expo-haptics';
import { router, useNavigation } from 'expo-router';
import {
  ChevronLeft,
  Clock,
  Eye,
  Flag,
  History,
  LogOut,
  MessageCircle,
  RotateCcw,
  Trophy,
  Undo2,
} from 'lucide-react-native';
import type { Difficulty } from '@tira/ai';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop, Svg } from 'react-native-svg';
import {
  getLegalMoves,
  isGameOver,
  type Move,
  type PlayerId,
  type Square,
  type Threat,
} from '@tira/engine';
import { Board } from '@/components/board/Board';
import { ActionFan, type ActionFanItem } from '@/components/game/ActionFan';
import { ArenaBackground } from '@/components/game/ArenaBackground';
import { RobotAvatar } from '@/components/game/RobotAvatar';
import { CocoDoMeioPopup } from '@/components/game/CocoDoMeioPopup';
import {
  GameOverOverlay,
  type EndStat,
  type EndVariant,
  type EndReward,
} from '@/components/game/GameOverOverlay';
import { NEON } from '@/components/game/neon';
import { ConfirmSheet } from '@/components/tira';
import { useGame } from '@/game/useGame';
import { isTrappedInMiddle } from '@/lib/cocoDoMeio';
import type { I18nKey } from '@/lib/i18n';
import { useT } from '@/lib/i18n/hook';
import { playSound } from '@/lib/sound';
import { useGameStore } from '@/store/game';
import { useSettings } from '@/store/settings';
import { boardGeometry, spacing, typography } from '@/theme';

const useNativeDriver = Platform.OS !== 'web';

/* Paleta neon da arena (literal, igual à web — partilhada com o leque de ações). */
const {
  green: GREEN,
  greenSoft: GREEN_SOFT,
  red: RED,
  redSoft: RED_SOFT,
  gold: GOLD,
  goldSoft: GOLD_SOFT,
} = NEON;

type BannerTone = 'green' | 'red' | 'gold';

const BANNER_TONE: Record<BannerTone, { from: string; to: string; text: string; glow: string }> = {
  green: {
    from: 'rgba(45,255,120,0.12)',
    to: 'rgba(45,255,120,0.95)',
    text: GREEN_SOFT,
    glow: 'rgba(45,255,120,0.85)',
  },
  red: {
    from: 'rgba(255,59,59,0.12)',
    to: 'rgba(255,59,59,0.95)',
    text: RED_SOFT,
    glow: 'rgba(255,59,59,0.85)',
  },
  gold: {
    from: 'rgba(245,180,38,0.12)',
    to: 'rgba(245,180,38,0.95)',
    text: GOLD_SOFT,
    glow: 'rgba(245,180,38,0.85)',
  },
};

function goBack(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

function formatClock(seconds: number): string {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function TurnDot({ color, reduceMotion }: { color: string; reduceMotion: boolean }) {
  const [opacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.35));

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0.35);
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 550, useNativeDriver }),
        Animated.timing(opacity, { toValue: 0.35, duration: 550, useNativeDriver }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [reduceMotion, opacity]);

  return <Animated.View style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: color, opacity }} />;
}

/* ============================================================
   RELÓGIO — estado local do turno (só este componente re-renderiza por segundo)
   ============================================================ */
const ClockSlot = memo(function ClockSlot({
  timePerTurn,
  active,
  isHuman,
  gameOver,
  turnKey,
  onTimeout,
  accentSoft,
}: {
  timePerTurn: number;
  active: boolean;
  isHuman: boolean;
  gameOver: boolean;
  turnKey: string;
  onTimeout: () => void;
  accentSoft: string;
}) {
  const { t } = useT();
  const hasClock = timePerTurn > 0;
  const [remaining, setRemaining] = useState(hasClock ? timePerTurn : 0);
  const [prevTurnKey, setPrevTurnKey] = useState<string | null>(active ? turnKey : null);
  const firedTurnKey = useRef<string | null>(null);
  const lastCountdownKey = useRef<string | null>(null);

  if (active && turnKey !== prevTurnKey) {
    setPrevTurnKey(turnKey);
    setRemaining(hasClock ? timePerTurn : 0);
  }

  useEffect(() => {
    firedTurnKey.current = null;
    lastCountdownKey.current = null;
  }, [turnKey]);

  useEffect(() => {
    if (!hasClock || !active || gameOver) return;
    const interval = setInterval(() => setRemaining((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(interval);
  }, [active, gameOver, hasClock]);

  useEffect(() => {
    if (!hasClock || !active || gameOver || !isHuman || remaining > 5 || remaining <= 0) return;
    const key = `${turnKey}:${remaining}`;
    if (lastCountdownKey.current === key) return;
    lastCountdownKey.current = key;
    Haptics.selectionAsync().catch(() => undefined);
    playSound('countdown');
  }, [remaining, active, gameOver, isHuman, hasClock, turnKey]);

  useEffect(() => {
    if (!hasClock || !active || gameOver || !isHuman || remaining !== 0) return;
    if (firedTurnKey.current === turnKey) return;
    firedTurnKey.current = turnKey;
    onTimeout();
  }, [remaining, active, gameOver, isHuman, hasClock, onTimeout, turnKey]);

  const lowTime = remaining <= 10;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
      <Clock
        size={12}
        color={lowTime && active ? RED_SOFT : 'rgba(255,255,255,0.55)'}
        strokeWidth={2.2}
      />
      <Text
        style={{
          color: lowTime && active ? RED_SOFT : active ? accentSoft : 'rgba(255,255,255,0.85)',
          fontFamily: typography.fontFamily.display,
          fontSize: 15,
          letterSpacing: typography.letterSpacing.display,
          lineHeight: 17,
          fontVariant: ['tabular-nums'],
        }}
      >
        {hasClock ? formatClock(remaining) : '—:—'}
      </Text>
      {active ? (
        <Text
          numberOfLines={1}
          style={{
            marginLeft: 'auto',
            color: accentSoft,
            fontSize: 9.5,
            fontFamily: typography.fontFamily.body,
            fontWeight: typography.fontWeight.bold,
            textTransform: 'uppercase',
          }}
        >
          {isHuman ? t('game.your_move') : t('game.thinking')}
        </Text>
      ) : !hasClock ? (
        <Text
          numberOfLines={1}
          style={{
            marginLeft: 'auto',
            color: 'rgba(255,255,255,0.45)',
            fontSize: 9.5,
            fontFamily: typography.fontFamily.body,
          }}
        >
          {t('game.no_clock')}
        </Text>
      ) : null}
    </View>
  );
});

/* ============================================================
   CARTÃO DE JOGADOR — avatar robot + relógio + estado (web PlayerCard)
   ============================================================ */
function PlayerCard({
  label,
  isP1,
  active,
  timePerTurn,
  isHuman,
  reduceMotion,
  gameOver,
  turnKey,
  onTimeout,
}: {
  label: string;
  isP1: boolean;
  active: boolean;
  timePerTurn: number;
  isHuman: boolean;
  reduceMotion: boolean;
  gameOver: boolean;
  turnKey: string;
  onTimeout: () => void;
}) {
  const accent = isP1 ? GREEN : RED;
  const accentSoft = isP1 ? GREEN_SOFT : RED_SOFT;

  /* Shadow suave pulsante enquanto o jogador está ativo — só a sombra
     respira (ciclo lento, easing suave). shadowOpacity anima no iOS/web;
     elevation acompanha no Android, onde shadowOpacity é ignorado. */
  const [glow] = useState(() => new Animated.Value(active ? 0.55 : 0));

  useEffect(() => {
    if (!active) {
      glow.setValue(0);
      return;
    }
    if (reduceMotion) {
      glow.setValue(0.55);
      return;
    }
    glow.setValue(0.35);
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 0.7,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(glow, {
          toValue: 0.35,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [active, reduceMotion, glow]);

  return (
    <Animated.View
      style={{
        position: 'relative',
        flex: 1,
        minWidth: 0,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: active ? accent : 'rgba(255,255,255,0.12)',
        backgroundColor: active
          ? isP1
            ? 'rgba(5,21,12,0.92)'
            : 'rgba(23,6,7,0.92)'
          : 'rgba(0,0,0,0.55)',
        padding: 6,
        shadowColor: active ? accent : 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: glow,
        shadowRadius: 16,
        elevation: glow.interpolate({ inputRange: [0, 0.7], outputRange: [0, 10] }),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 999,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: accent,
            backgroundColor: '#0a120e',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: accent,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.65,
            shadowRadius: 10,
            elevation: 6,
          }}
        >
          <RobotAvatar variant={isHuman ? 'human' : 'ai'} size={24} />
        </View>
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            color: '#FFFFFF',
            fontSize: 12,
            fontFamily: typography.fontFamily.body,
            fontWeight: typography.fontWeight.bold,
            paddingRight: 4,
          }}
        >
          {label}
        </Text>
        {active ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: 2,
              top: 2,
              shadowColor: accent,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 1,
              shadowRadius: 8,
              elevation: 6,
            }}
          >
            <TurnDot color={accent} reduceMotion={reduceMotion} />
          </View>
        ) : null}
      </View>

      <ClockSlot
        timePerTurn={timePerTurn}
        active={active}
        isHuman={isHuman}
        gameOver={gameOver}
        turnKey={turnKey}
        onTimeout={onTimeout}
        accentSoft={accentSoft}
      />
    </Animated.View>
  );
}

/* ============================================================
   BANNER HEXAGONAL — painel neon de estado (web StatusBanner)
   ============================================================ */
function StatusBanner({
  tone,
  text,
  moveCount,
  reduceMotion,
}: {
  tone: BannerTone;
  text: string;
  moveCount: number;
  reduceMotion: boolean;
}) {
  const w = 360;
  const h = 28;
  const c = BANNER_TONE[tone];
  const [fade] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [slide] = useState(() => new Animated.Value(reduceMotion ? 0 : -6));
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      fade.setValue(1);
      slide.setValue(0);
      pulse.setValue(1);
      return;
    }
    fade.setValue(0);
    slide.setValue(-6);
    pulse.setValue(0.96);
    const anim = Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver }),
      Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver }),
      Animated.spring(pulse, { toValue: 1, stiffness: 420, damping: 22, useNativeDriver }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [text, moveCount, tone, reduceMotion, fade, slide, pulse]);

  const outer = `M16 0 L${w - 16} 0 L${w} ${h / 2} L${w - 16} ${h} L16 ${h} L0 ${h / 2} Z`;
  const inner = `M18 2 L${w - 18} 2 L${w - 2} ${h / 2} L${w - 18} ${h - 2} L18 ${h - 2} L2 ${h / 2} Z`;

  return (
    <View style={{ alignItems: 'center', marginTop: spacing[2], marginBottom: spacing[6] }}>
      <View style={{ position: 'relative', width: w, height: h }}>
        <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <Defs>
            <LinearGradient id="tira-banner-edge" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={c.from} />
              <Stop offset="0.5" stopColor={c.to} />
              <Stop offset="1" stopColor={c.from} />
            </LinearGradient>
          </Defs>
          <Path d={outer} fill="url(#tira-banner-edge)" />
          <Path d={inner} fill="#050c09" />
        </Svg>
        <Animated.View
          style={{
            position: 'absolute',
            left: 32,
            right: 32,
            top: 0,
            height: h,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: fade,
            transform: [{ translateY: slide }, { scale: pulse }],
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              color: c.text,
              fontSize: 13.5,
              fontFamily: typography.fontFamily.body,
              fontWeight: typography.fontWeight.semibold,
              textAlign: 'center',
              textShadowColor: c.glow,
              textShadowOffset: { width: 0, height: 0 },
              textShadowRadius: 10,
            }}
          >
            {text}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

function BoardPedestal({
  width,
  color,
  reduceMotion,
}: {
  width: number;
  color: string;
  reduceMotion: boolean;
}) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '').replace(/[^a-zA-Z0-9]/g, '');
  const [glow] = useState(() => new Animated.Value(reduceMotion ? 0.55 : 0.32));

  useEffect(() => {
    if (reduceMotion) {
      glow.setValue(0.55);
      return;
    }
    glow.setValue(0.32);
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 0.62, duration: 1600, useNativeDriver }),
        Animated.timing(glow, { toValue: 0.32, duration: 1600, useNativeDriver }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [reduceMotion, glow]);

  const boardHeight = width * 0.68;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -36,
        right: -36,
        top: boardHeight * 0.08,
        height: boardHeight * 0.95,
      }}
    >
      <Animated.View style={{ width: '100%', height: '100%', opacity: glow }}>
        <Svg width="100%" height="100%" viewBox="0 0 400 240" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={`${uid}-pedestal`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={color} stopOpacity="0.85" />
              <Stop offset="0.55" stopColor={color} stopOpacity="0.22" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx="200" cy="126" rx="196" ry="106" fill={`url(#${uid}-pedestal)`} />
          <Path d="M28 192 L372 192" stroke={color} strokeWidth="2" strokeOpacity="0.5" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const MemoPlayerCard = memo(PlayerCard);
const MemoStatusBanner = memo(StatusBanner);
const MemoBoardPedestal = memo(BoardPedestal);

const EMPTY_MOVES: readonly Move[] = [];
const EMPTY_THREATS: readonly Threat[] = [];

/* ============================================================
   ECRÃ PRINCIPAL
   ============================================================ */
export default function GameScreen() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const {
    state,
    mode,
    difficulty,
    humanSide,
    selectedSquare,
    validTargets,
    lastMove,
    winner,
    isAiThinking,
    moveCount,
    currentThreats,
    showThreats,
    timePerTurn,
    startTime,
    selectSquare,
    attemptMove,
    resign,
    restart,
    undo,
    toggleThreats,
  } = useGame();
  const reduceMotion = useSettings((s) => s.reduceMotion);

  const gameOver = isGameOver(state);
  const isHumanTurnNow =
    mode === 'pvp' || ((mode === 'pve' || mode === 'practice') && state.currentPlayer === humanSide);
  const isBoardDisabled =
    gameOver ||
    mode === 'cvc' ||
    ((mode === 'pve' || mode === 'practice') && state.currentPlayer !== humanSide);

  const handleTimeout = useCallback((player: PlayerId) => {
    const current = useGameStore.getState();
    if (current.timePerTurn <= 0 || isGameOver(current.state)) return;
    if (current.state.currentPlayer !== player) return;
    const legal = getLegalMoves(current.state, player);
    if (legal.length === 0) return;
    const move = legal[Math.floor(Math.random() * legal.length)];
    current.selectSquare(move.from);
    current.attemptMove(move.to);
  }, []);
  const handleP1Timeout = useCallback(() => handleTimeout('P1'), [handleTimeout]);
  const handleP2Timeout = useCallback(() => handleTimeout('P2'), [handleTimeout]);

  const hydrated = useGameStore.persist.hasHydrated();
  const [gameOverTransition, setGameOverTransition] = useState({
    gameOver,
    hydrated,
    show: hydrated && gameOver,
  });
  if (gameOverTransition.hydrated !== hydrated) {
    setGameOverTransition({ gameOver, hydrated, show: gameOver });
  } else if (hydrated && gameOver !== gameOverTransition.gameOver) {
    setGameOverTransition({ gameOver, hydrated, show: gameOver });
  }
  const showGameOver = hydrated && gameOverTransition.show && gameOver;

  const { width, height: windowHeight } = useWindowDimensions();
  const boardSize = Math.max(
    200,
    Math.min(
      boardGeometry.gridSizePresets.lg + 40,
      width - spacing[2],
      Math.round((windowHeight - 128) / 0.68),
    ),
  );

  /* Háptica de fim de jogo (vitória/empate = sucesso, derrota = aviso) */
  useEffect(() => {
    if (!showGameOver) return;
    const success = winner === null || mode === 'pvp' || winner === humanSide;
    Haptics.notificationAsync(
      success
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning,
    ).catch(() => undefined);
  }, [showGameOver, winner, mode, humanSide]);

  const onSquarePress = useCallback(
    (sq: Square) => {
      if (isBoardDisabled) return;
      const cell = state.board[sq - 1];
      if (cell === state.currentPlayer) {
        Haptics.selectionAsync().catch(() => undefined);
        selectSquare(sq);
      } else if (selectedSquare && validTargets.includes(sq)) {
        const before = useGameStore.getState().moveCount;
        attemptMove(sq);
        const after = useGameStore.getState().moveCount;
        if (after > before) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
        }
      }
    },
    [isBoardDisabled, state, selectedSquare, validTargets, selectSquare, attemptMove],
  );

  /* Derivados de apresentação */
  const legalMoves: readonly Move[] = useMemo(
    () => (selectedSquare ? validTargets.map((to) => ({ from: selectedSquare, to })) : EMPTY_MOVES),
    [selectedSquare, validTargets],
  );
  const [stateKey, setStateKey] = useState({ snapshot: state, key: 0 });
  if (stateKey.snapshot !== state) {
    setStateKey({ snapshot: state, key: stateKey.key + 1 });
  }
  const turnKey = `${startTime}:${stateKey.key}`;

  const flipped = (mode === 'pve' || mode === 'practice') && humanSide === 'P2';
  const p1Active = state.currentPlayer === 'P1' && !gameOver;
  const p2Active = state.currentPlayer === 'P2' && !gameOver;

  const modeLabel =
    mode === 'pvp'
      ? t('mode.pvp')
      : mode === 'pve'
        ? t('game.vs_ai')
        : mode === 'cvc'
          ? t('mode.cvc')
          : t('mode.practice');
  const p1Label =
    mode === 'pvp'
      ? t('game.player1')
      : mode === 'cvc'
        ? `${t('game.ia')} (P1)`
        : humanSide === 'P1'
          ? t('game.you')
          : `${t('game.ia')} ${t(`diff.${difficulty}`)}`;
  const p2Label =
    mode === 'pvp'
      ? t('game.player2')
      : mode === 'cvc'
        ? `${t('game.ia')} (P2)`
        : humanSide === 'P2'
          ? t('game.you')
          : `${t('game.ia')} ${t(`diff.${difficulty}`)}`;

  function statusText(): string {
    if (state.status === 'WIN_P1' || state.status === 'WIN_P2') {
      if (mode === 'pvp') return t('game.player_won', { n: state.winner === 'P1' ? 1 : 2 });
      if (mode === 'cvc') return t('result.win');
      return state.winner === humanSide ? t('game.win_status') : t('game.lose_status');
    }
    if (state.status === 'DRAW') return t('game.draw');
    if (mode === 'cvc') return isAiThinking ? t('game.ai_thinking') : 'IA vs IA';
    if (isAiThinking) return t('game.ai_thinking');
    if (isHumanTurnNow) {
      if (showThreats && currentThreats.length > 0) return t('game.threat_warning');
      return t('game.your_turn');
    }
    return t('game.opponent_turn');
  }
  const bannerTone: BannerTone = gameOver ? 'gold' : p1Active ? 'green' : 'red';

  /* Confirmações de Desistir/Sair — Modal próprio (RN Alert é no-op no web) */
  const [confirmAction, setConfirmAction] = useState<'resign' | 'exit' | null>(null);
  const isExitConfirm = confirmAction === 'exit';
  const exitAllowedRef = useRef(false);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (event: { preventDefault: () => void }) => {
      if (exitAllowedRef.current) {
        exitAllowedRef.current = false;
        return;
      }
      event.preventDefault();
      setConfirmAction('exit');
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => () => { exitAllowedRef.current = false; }, []);

  const runConfirmAction = () => {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === 'resign') {
      resign();
      return;
    }
    if (action === 'exit') {
      if (!gameOver) resign();
      exitAllowedRef.current = true;
      goBack();
    }
  };

  const canUndo = moveCount > 0 && mode !== 'cvc';
  const openResign = useCallback(() => setConfirmAction('resign'), []);
  const openExit = useCallback(() => setConfirmAction('exit'), []);
  const fanItems: readonly ActionFanItem[] = useMemo(
    () => [
      { icon: Undo2, label: t('game.undo'), tone: 'green', disabled: !canUndo || gameOver, onPress: undo },
      { icon: Eye, label: showThreats ? t('game.hide') : t('game.threats'), tone: 'gold', onPress: toggleThreats },
      { icon: RotateCcw, label: t('game.restart'), tone: 'green', onPress: restart },
      { icon: Flag, label: t('game.resign'), tone: 'red', disabled: gameOver, onPress: openResign },
      {
        icon: MessageCircle,
        label: t('settings.how_to_play'),
        tone: 'outline',
        onPress: () => router.push('/how-to-play'),
      },
      { icon: LogOut, label: t('game.exit'), tone: 'outline', onPress: openExit },
    ],
    [t, canUndo, gameOver, showThreats, undo, toggleThreats, restart, openResign, openExit],
  );

  const headerButton: StyleProp<ViewStyle> = {
    width: 44,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#030705', paddingTop: insets.top }}>
      <ArenaBackground />

      {/* Cabeçalho da partida */}
      <View
        style={{
          position: 'relative',
          zIndex: 30,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing[2],
          paddingHorizontal: spacing[2],
          paddingTop: 8,
          paddingBottom: 2,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nav.back')}
          onPress={openExit}
          style={({ pressed }) => [headerButton, { opacity: pressed ? 0.7 : 1 }]}
        >
          <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>

        <View style={{ flex: 1, alignItems: 'center', minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#FFFFFF',
              fontSize: 12.5,
              fontFamily: typography.fontFamily.body,
              fontWeight: typography.fontWeight.bold,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {modeLabel}
            {mode !== 'pvp' ? (
              <>
                {' · '}
                <Text style={{ color: GREEN_SOFT, textShadowColor: GREEN, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 }}>
                  {t(`diff.${difficulty}`)}
                </Text>
              </>
            ) : null}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginTop: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Trophy size={12} color="rgba(255,255,255,0.7)" />
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontFamily: typography.fontFamily.display,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {moveCount}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontFamily: typography.fontFamily.body }}>
                {t('game.moves')}
              </Text>
            </View>
            <View style={{ width: 1, height: 12, backgroundColor: 'rgba(255,255,255,0.18)' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <History size={12} color={GOLD} />
              <Text
                style={{
                  color: GOLD_SOFT,
                  fontSize: 12,
                  fontFamily: typography.fontFamily.display,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {state.history.length}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontFamily: typography.fontFamily.body }}>
                {t('profile.history')}
              </Text>
            </View>
            {showThreats ? (
              <>
                <View style={{ width: 1, height: 12, backgroundColor: 'rgba(255,255,255,0.18)' }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Eye size={12} color={RED_SOFT} />
                  <Text
                    style={{
                      color: RED_SOFT,
                      fontSize: 12,
                      fontFamily: typography.fontFamily.display,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {currentThreats.length}
                  </Text>
                </View>
              </>
            ) : null}
          </View>
        </View>

        <View style={{ width: 44, height: 44 }} />
      </View>

      {/* Área principal */}
      <ScrollView
        style={{ position: 'relative', zIndex: 10, flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'flex-start',
          paddingHorizontal: spacing[2],
          paddingTop: spacing[4],
          paddingBottom: Math.max(spacing[2], insets.bottom + 4),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Jogadores + relógios + VS */}
        <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 6, marginBottom: spacing[5] }}>
          <MemoPlayerCard
            label={p1Label}
            isP1
            active={p1Active}
            timePerTurn={timePerTurn}
            gameOver={gameOver}
            turnKey={turnKey}
            onTimeout={handleP1Timeout}
            isHuman={mode === 'pvp' || (mode !== 'cvc' && humanSide === 'P1')}
            reduceMotion={reduceMotion}
          />
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 0 }}>
            <Text
              style={{
                color: '#FFFFFF',
                fontFamily: typography.fontFamily.display,
                fontStyle: 'italic',
                fontSize: 18,
                lineHeight: 20,
                letterSpacing: typography.letterSpacing.display,
                textShadowColor: 'rgba(45,255,120,0.85)',
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 16,
              }}
            >
              VS
            </Text>
          </View>
          <MemoPlayerCard
            label={p2Label}
            isP1={false}
            active={p2Active}
            timePerTurn={timePerTurn}
            gameOver={gameOver}
            turnKey={turnKey}
            onTimeout={handleP2Timeout}
            isHuman={mode === 'pvp' || (mode !== 'cvc' && humanSide === 'P2')}
            reduceMotion={reduceMotion}
          />
        </View>

        {/* Banner de estado */}
        {isAiThinking ? (
          <View style={{ position: 'absolute', right: 6, top: -26, zIndex: 2 }}>
            <ActivityIndicator size="small" color={GOLD} />
          </View>
        ) : null}
        <MemoStatusBanner
          tone={bannerTone}
          text={statusText()}
          moveCount={moveCount}
          reduceMotion={reduceMotion}
        />

        {/* Tabuleiro direto na arena — sem moldura HUD */}
        <View style={{ alignItems: 'center', marginTop: spacing[4], marginBottom: spacing[2] }}>
          <MemoBoardPedestal width={boardSize} color={GREEN} reduceMotion={reduceMotion} />
          <Board
            state={state}
            selectedSquare={selectedSquare}
            legalMoves={legalMoves}
            lastMove={lastMove}
            threats={showThreats ? currentThreats : EMPTY_THREATS}
            flipped={flipped}
            size={boardSize}
            onSquarePress={onSquarePress}
            testID="game-board"
          />
        </View>

      </ScrollView>

      <ActionFan
        items={fanItems}
        placement="header"
        topInset={insets.top + 8}
        reduceMotion={reduceMotion}
      />

      {/* "Tira o coco do meio" + overlay de fim de jogo */}
      <CocoDoMeioPopup active={!gameOver && isTrappedInMiddle(state)} />
      {showGameOver ? <FinalOverlay reduceMotion={reduceMotion} /> : null}

      <ConfirmSheet
        visible={confirmAction !== null}
        title={isExitConfirm ? t('game.exit.confirm') : t('game.resign.confirm')}
        description={isExitConfirm ? t('game.exit.desc') : t('game.resign.desc')}
        cancelLabel={isExitConfirm ? t('common.continue') : t('common.cancel')}
        confirmLabel={isExitConfirm ? t('game.exit') : t('common.yes_resign')}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runConfirmAction}
      />
    </View>
  );
}

/* ============================================================
   OVERLAY DE FIM DE JOGO
   ============================================================ */
const LINE_LABEL_KEYS: Record<string, I18nKey> = {
  '1,2,3': 'game.line.bottom',
  '4,5,6': 'game.line.mid',
  '7,8,9': 'game.line.top',
  '1,4,7': 'game.line.col_left',
  '2,5,8': 'game.line.col_mid',
  '3,6,9': 'game.line.col_right',
  '1,5,9': 'game.line.diag_main',
  '3,5,7': 'game.line.diag_sec',
};

function describeLine(line: readonly number[], t: (key: I18nKey) => string): string {
  const key = [...line].sort((a, b) => a - b).join(',');
  return t(LINE_LABEL_KEYS[key] ?? 'game.line.other');
}

const DIFFICULTY_KEY: Record<Difficulty, I18nKey> = {
  easy: 'diff.easy',
  medium: 'diff.medium',
  hard: 'diff.hard',
  perfect: 'diff.perfect',
};

function formatDuration(startTime: number): string {
  if (!startTime) return '0s';
  const sec = Math.max(0, Math.round((Date.now() - startTime) / 1000));
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function FinalOverlay({ reduceMotion }: { reduceMotion: boolean }) {
  const { t } = useT();
  const {
    winner,
    mode,
    humanSide,
    state,
    winningLine,
    lastMove,
    restart,
    moveCount,
    startTime,
    difficulty,
    lastResult,
  } = useGame();

  const isDraw = winner === null;
  const humanWon = (mode === 'pve' || mode === 'practice') && winner === humanSide;
  const humanLost =
    (mode === 'pve' || mode === 'practice') && winner !== null && winner !== humanSide;
  const variant: EndVariant = isDraw ? 'draw' : humanLost ? 'loss' : 'win';

  const title = isDraw
    ? t('game.draw')
    : mode === 'pve' || mode === 'practice'
      ? humanWon
        ? t('game.victory')
        : t('game.defeat')
      : mode === 'cvc'
        ? t('game.ai_won', { n: winner === 'P1' ? 1 : 2 })
        : t('game.player_won', { n: winner === 'P1' ? 1 : 2 });

  const subtitle = isDraw
    ? t('game.draw.desc')
    : winner !== null && winningLine !== null && winningLine.length === 3
      ? mode === 'pve' || mode === 'practice'
        ? humanWon
          ? t('game.win.human')
          : t('game.win.ai')
        : t('game.win.line')
      : t('game.end.no_winner');

  const stats: EndStat[] = [
    { label: t('game.end.stat.moves'), value: String(moveCount) },
    { label: t('game.end.stat.duration'), value: formatDuration(startTime) },
  ];
  if (mode === 'pve') {
    stats.push({ label: t('game.end.stat.difficulty'), value: t(DIFFICULTY_KEY[difficulty]) });
  }

  const rewards: EndReward[] | undefined = lastResult
    ? [
        { kind: 'xp', label: t('game.end.reward.xp'), amount: lastResult.deltas.xp },
        { kind: 'elo', label: t('game.end.reward.elo'), amount: lastResult.deltas.elo },
        { kind: 'coins', label: t('game.end.reward.coins'), amount: lastResult.deltas.coins },
      ]
    : undefined;

  const firstAchievement = lastResult?.unlockedAchievements[0];
  const note = winner && winningLine && winningLine.length === 3
    ? [t('game.end.won_by'), describeLine(winningLine, t)].join(' ')
    : lastMove
      ? t('game.end.last_move', { from: lastMove.from, to: lastMove.to })
      : isDraw
        ? t('game.end.no_line_draw')
        : t('game.end.no_line');

  return (
    <GameOverOverlay
      variant={variant}
      title={title}
      subtitle={subtitle}
      stats={stats}
      rewards={rewards}
      levelUp={lastResult?.leveledUp}
      achievement={firstAchievement ? { icon: firstAchievement.icon, title: firstAchievement.title } : undefined}
      boardLabel={winner && winningLine && winningLine.length === 3 ? t('game.end.board_win') : t('game.end.board_final')}
      board={<Board state={state} size="sm" lastMove={lastMove} />}
      note={note}
      actions={[
        { label: t('game.play_again'), onPress: restart, tone: 'primary' },
        { label: t('game.exit'), onPress: goBack, tone: 'outline' },
      ]}
      reduceMotion={reduceMotion}
      confetti
    />
  );
}
