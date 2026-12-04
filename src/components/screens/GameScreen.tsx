'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
} from 'lucide-react';
import { getLegalMoves, isGameOver, type Move, type PlayerId, type Square, type Threat } from '@tira/engine';
import { useApp } from '@/store/app';
import { useGame } from '@/store/game';
import { useSettings } from '@/store/settings';
import { useI18n } from '@/lib/i18n/hook';
import type { I18nKey, I18nVars } from '@/lib/i18n';
import { playSound } from '@/lib/sound';
import { Board } from '@/components/game/Board';
import { ArenaBackground } from '@/components/game/ArenaBackground';
import { RobotAvatar } from '@/components/game/RobotAvatar';
import { CocoDoMeioPopup } from '@/components/game/CocoDoMeioPopup';
import { ActionFan, type ActionFanItem } from '@/components/game/ActionFan';
import { GameOverOverlay, type EndStat, type EndVariant, type EndReward } from '@/components/game/GameOverOverlay';
import { NEON } from '@/components/game/neon';
import { isTrappedInMiddle } from '@/lib/cocoDoMeio';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

type Translator = (key: I18nKey, vars?: I18nVars) => string;

const { green: GREEN, greenSoft: GREEN_SOFT, red: RED, redSoft: RED_SOFT, gold: GOLD, goldSoft: GOLD_SOFT } = NEON;

type BannerTone = 'green' | 'red' | 'gold';

const BANNER_TONE: Record<BannerTone, { from: string; to: string; text: string; glow: string }> = {
  green: { from: 'rgba(45,255,120,0.12)', to: 'rgba(45,255,120,0.95)', text: GREEN_SOFT, glow: 'rgba(45,255,120,0.85)' },
  red: { from: 'rgba(255,59,59,0.12)', to: 'rgba(255,59,59,0.95)', text: RED_SOFT, glow: 'rgba(255,59,59,0.85)' },
  gold: { from: 'rgba(245,180,38,0.12)', to: 'rgba(245,180,38,0.95)', text: GOLD_SOFT, glow: 'rgba(245,180,38,0.85)' },
};

function formatClock(seconds: number): string {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function GameScreen() {
  const { t } = useI18n();
  const navigate = useApp((s) => s.navigate);
  const back = useApp((s) => s.back);
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const {
    state,
    mode,
    difficulty,
    humanSide,
    selectedSquare,
    validTargets,
    lastMove,
    winner,
    winningLine,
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
    lastResult,
  } = useGame();

  const gameOver = isGameOver(state);
  const isBoardDisabled =
    gameOver || mode === 'cvc' || ((mode === 'pve' || mode === 'practice') && state.currentPlayer !== humanSide);

  const handleTimeout = useCallback((player: PlayerId) => {
    const current = useGame.getState();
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

  const onSquareClick = useCallback(
    (sq: Square) => {
      if (isBoardDisabled) return;
      const cell = state.board[sq - 1];
      if (cell === state.currentPlayer) {
        selectSquare(sq);
      } else if (selectedSquare && validTargets.includes(sq)) {
        attemptMove(sq);
      }
    },
    [isBoardDisabled, state, selectedSquare, validTargets, selectSquare, attemptMove],
  );

  const [confirmAction, setConfirmAction] = useState<'resign' | 'exit' | null>(null);
  const isExitConfirm = confirmAction === 'exit';
  const runConfirmAction = useCallback(() => {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === 'resign') {
      resign();
      return;
    }
    if (action === 'exit') {
      if (!isGameOver(useGame.getState().state)) resign();
      back();
    }
  }, [confirmAction, resign, back]);

  const flipped = (mode === 'pve' || mode === 'practice') && humanSide === 'P2';
  const p1Active = state.currentPlayer === 'P1' && !gameOver;
  const p2Active = state.currentPlayer === 'P2' && !gameOver;
  const turnKey = `${startTime}:${state.moveCount}:${state.currentPlayer}`;

  const modeLabel =
    mode === 'pvp' ? t('mode.pvp') : mode === 'pve' ? t('game.vs_ai') : mode === 'cvc' ? t('mode.cvc') : t('mode.practice');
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

  const bannerTone: BannerTone = gameOver ? 'gold' : p1Active ? 'green' : 'red';
  const threatSquares: Square[] = showThreats ? currentThreats.map((th) => th.to) : [];

  const canUndo = moveCount > 0 && mode !== 'cvc';
  const fanItems: readonly ActionFanItem[] = useMemo(
    () => [
      { icon: Undo2, label: t('game.undo'), tone: 'green', disabled: !canUndo || gameOver, onClick: undo },
      { icon: Eye, label: showThreats ? t('game.hide') : t('game.threats'), tone: 'gold', onClick: toggleThreats },
      { icon: RotateCcw, label: t('game.restart'), tone: 'green', onClick: restart },
      { icon: Flag, label: t('game.resign'), tone: 'red', disabled: gameOver, onClick: () => setConfirmAction('resign') },
      { icon: MessageCircle, label: t('settings.how_to_play'), tone: 'outline', onClick: () => navigate('how-to-play') },
      { icon: LogOut, label: t('game.exit'), tone: 'outline', onClick: () => setConfirmAction('exit') },
    ],
    [t, canUndo, gameOver, showThreats, undo, toggleThreats, restart, navigate],
  );

  return (
    <div className="fixed inset-0 z-40 flex min-h-screen-safe flex-col overflow-hidden bg-background">
      <ArenaBackground />

      <header className="relative z-30 px-2 pb-0.5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setConfirmAction('exit')}
            className="h-11 w-11 shrink-0 rounded-full border border-white/12 bg-black/55 text-white/90 backdrop-blur-sm transition hover:bg-black/75 active:scale-95"
            aria-label={t('nav.back')}
          >
            <ChevronLeft className="mx-auto h-[22px] w-[22px]" strokeWidth={2.4} />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white">
              {modeLabel}
              {mode !== 'pvp' ? (
                <>
                  {' · '}
                  <span style={{ color: GREEN_SOFT, textShadow: `0 0 10px ${GREEN}` }}>{t(`diff.${difficulty}`)}</span>
                </>
              ) : null}
            </p>
            <div className="mt-0.5 flex items-center justify-center gap-2 text-[10.5px] text-white/70">
              <span className="inline-flex items-center gap-1">
                <Trophy className="h-3 w-3 text-white/70" />
                <span className="font-display text-[12px] tabular-nums text-white">{moveCount}</span>
                <span>{t('game.moves')}</span>
              </span>
              <span className="h-3 w-px bg-white/20" />
              <span className="inline-flex items-center gap-1">
                <History className="h-3 w-3" style={{ color: GOLD }} />
                <span className="font-display text-[12px] tabular-nums" style={{ color: GOLD_SOFT }}>
                  {state.history.length}
                </span>
                <span>{t('profile.history')}</span>
              </span>
              {showThreats ? (
                <>
                  <span className="h-3 w-px bg-white/20" />
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3 w-3" style={{ color: RED_SOFT }} />
                    <span className="font-display text-[12px] tabular-nums" style={{ color: RED_SOFT }}>
                      {currentThreats.length}
                    </span>
                  </span>
                </>
              ) : null}
            </div>
          </div>

          <div className="h-11 w-11 shrink-0" />
        </div>
      </header>

      <div className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-4 scrollbar-custom sm:px-3">
        <div className="mx-auto mb-5 flex w-full max-w-[900px] items-stretch gap-1.5 min-w-0">
          <PlayerCard
            label={p1Label}
            isP1
            active={p1Active}
            timePerTurn={timePerTurn}
            isHuman={mode === 'pvp' || (mode !== 'cvc' && humanSide === 'P1')}
            gameOver={gameOver}
            turnKey={turnKey}
            onTimeout={handleP1Timeout}
            reduceMotion={reduceMotion}
          />
          <div className="flex shrink-0 items-center justify-center px-0">
            <span
              className="font-display text-[18px] italic leading-none text-white sm:text-[22px]"
              style={{ textShadow: '0 0 16px rgba(45,255,120,0.85)' }}
              aria-hidden
            >
              VS
            </span>
          </div>
          <PlayerCard
            label={p2Label}
            isP1={false}
            active={p2Active}
            timePerTurn={timePerTurn}
            isHuman={mode === 'pvp' || (mode !== 'cvc' && humanSide === 'P2')}
            gameOver={gameOver}
            turnKey={turnKey}
            onTimeout={handleP2Timeout}
            reduceMotion={reduceMotion}
          />
        </div>

        <div className="relative mx-auto w-full max-w-[900px]">
          {isAiThinking ? (
            <div className="absolute right-1.5 -top-6 z-[2] h-4 w-4 animate-spin rounded-full border-2 border-[rgba(245,180,38,0.25)] border-t-[#F5B426]" />
          ) : null}
          <StatusBanner
            tone={bannerTone}
            text={getStatusMessage(state, mode, humanSide, isAiThinking, showThreats, currentThreats, t)}
            moveCount={moveCount}
            reduceMotion={reduceMotion}
          />
        </div>

        <div className="relative mb-2 mt-4 flex justify-center px-1">
          <BoardPedestal widthClass="max-w-[360px] lg:max-w-[520px]" color={GREEN} reduceMotion={reduceMotion} />
          <Board
            board={state.board}
            selectedSquare={selectedSquare}
            validTargets={validTargets}
            lastMove={lastMove}
            winningLine={winningLine}
            threatSquares={threatSquares}
            onSquareClick={onSquareClick}
            flipped={flipped}
            disabled={isBoardDisabled}
            size="md"
          />
        </div>
      </div>

      <ActionFan items={fanItems} placement="header" topInset={8} reduceMotion={reduceMotion} />

      <CocoDoMeioPopup active={!gameOver && isTrappedInMiddle(state)} moveCount={state.moveCount} />

      <AnimatePresence>
        {gameOver ? (
          <FinalOverlay
            winner={winner}
            mode={mode}
            humanSide={humanSide}
            difficulty={difficulty}
            state={state}
            winningLine={winningLine}
            lastMove={lastMove}
            moveCount={moveCount}
            startTime={startTime}
            lastResult={lastResult}
            onRestart={restart}
            onExit={back}
            reduceMotion={reduceMotion}
            t={t}
          />
        ) : null}
      </AnimatePresence>

      <AlertDialog open={confirmAction !== null} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isExitConfirm ? t('game.exit.confirm') : t('game.resign.confirm')}</AlertDialogTitle>
            <AlertDialogDescription>{isExitConfirm ? t('game.exit.desc') : t('game.resign.desc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{isExitConfirm ? t('common.continue') : t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={runConfirmAction}
              className={cn(isExitConfirm ? '' : 'bg-p2 text-white hover:bg-p2/90')}
            >
              {isExitConfirm ? t('game.exit') : t('common.yes_resign')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
function ClockSlot({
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
  const { t } = useI18n();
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
    <div className="mt-1 flex items-center gap-1">
      <Clock className="h-3 w-3 shrink-0" style={{ color: lowTime && active ? RED_SOFT : 'rgba(255,255,255,0.55)' }} strokeWidth={2.2} />
      <span
        className="font-display text-[15px] leading-[17px] tabular-nums"
        style={{ color: lowTime && active ? RED_SOFT : active ? accentSoft : 'rgba(255,255,255,0.85)' }}
      >
        {hasClock ? formatClock(remaining) : '—:—'}
      </span>
      {active ? (
        <span
          className="ml-auto truncate text-[9.5px] font-bold uppercase"
          style={{ color: accentSoft }}
        >
          {isHuman ? t('game.your_move') : t('game.thinking')}
        </span>
      ) : !hasClock ? (
        <span className="ml-auto truncate text-[9.5px] text-white/45">{t('game.no_clock')}</span>
      ) : null}
    </div>
  );
}



function PlayerCard({
  label,
  isP1,
  active,
  timePerTurn,
  isHuman,
  gameOver,
  turnKey,
  onTimeout,
  reduceMotion,
}: {
  label: string;
  isP1: boolean;
  active: boolean;
  timePerTurn: number;
  isHuman: boolean;
  gameOver: boolean;
  turnKey: string;
  onTimeout: () => void;
  reduceMotion: boolean;
}) {
  const accent = isP1 ? GREEN : RED;
  const accentSoft = isP1 ? GREEN_SOFT : RED_SOFT;
  return (
    <motion.div
      className="relative min-w-0 flex-1 rounded-2xl border p-1.5"
      animate={
        active && !reduceMotion
          ? { boxShadow: [`0 0 10px ${accent}59`, `0 0 18px ${accent}99`, `0 0 10px ${accent}59`] }
          : { boxShadow: active ? `0 0 14px ${accent}88` : '0 0 0 rgba(0,0,0,0)' }
      }
      transition={active && !reduceMotion ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
      style={{
        borderColor: active ? accent : 'rgba(255,255,255,0.12)',
        backgroundColor: active ? (isP1 ? 'rgba(5,21,12,0.92)' : 'rgba(23,6,7,0.92)') : 'rgba(0,0,0,0.55)',
      }}
    >
      <div className="flex items-center gap-1.5">
        <div
          className="flex h-[26px] w-[26px] shrink-0 items-center justify-center overflow-hidden rounded-full border bg-[#0a120e]"
          style={{
            borderColor: accent,
            boxShadow: `0 0 10px ${accent}a6`,
          }}
        >
          <RobotAvatar variant={isHuman ? 'human' : 'ai'} className="h-6 w-6" />
        </div>
        <span className="min-w-0 flex-1 truncate pr-1 text-[12px] font-bold text-white">{label}</span>
        {active ? (
          <span
            className={cn('absolute right-2 top-2 h-2.5 w-2.5 rounded-full', !reduceMotion && 'animate-pulse-glow')}
            style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
            aria-hidden
          />
        ) : null}
      </div>

      <ClockSlot
        timePerTurn={timePerTurn}
        active={active}
        isHuman={isHuman}
        gameOver={gameOver}
        turnKey={turnKey}
        onTimeout={onTimeout}
        accentSoft={accentSoft}
      />
    </motion.div>
  );
}

/* memo removed */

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
  const outer = `M16 0 L${w - 16} 0 L${w} ${h / 2} L${w - 16} ${h} L16 ${h} L0 ${h / 2} Z`;
  const inner = `M18 2 L${w - 18} 2 L${w - 2} ${h / 2} L${w - 18} ${h - 2} L18 ${h - 2} L2 ${h / 2} Z`;
  return (
    <div className="mb-1.5 mt-2 flex justify-center">
      <div className="relative" style={{ width: w, height: h }}>
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
          <defs>
            <linearGradient id="tira-banner-edge-web" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={c.from} />
              <stop offset="0.5" stopColor={c.to} />
              <stop offset="1" stopColor={c.from} />
            </linearGradient>
          </defs>
          <path d={outer} fill="url(#tira-banner-edge-web)" />
          <path d={inner} fill="#050c09" />
        </svg>
        <AnimatePresence mode="wait">
          <motion.div
            key={`${text}:${moveCount}:${tone}`}
            initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: reduceMotion ? 0 : 0.22 }}
            className="absolute inset-x-8 top-0 flex h-full items-center justify-center"
          >
            <p
              className="truncate text-center text-[13.5px] font-semibold"
              style={{ color: c.text, textShadow: `0 0 10px ${c.glow}` }}
            >
              {text}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* memo removed */

function BoardPedestal({
  widthClass,
  color,
  reduceMotion,
}: {
  widthClass: string;
  color: string;
  reduceMotion: boolean;
}) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  return (
    <div className={cn('pointer-events-none absolute inset-x-0 top-0 flex justify-center', widthClass)} aria-hidden>
      <div className="relative w-full" style={{ aspectRatio: '1520 / 1034' }}>
        <motion.div
          className="absolute -inset-x-[9%] top-[8%] h-[95%]"
          animate={reduceMotion ? { opacity: 0.55 } : { opacity: [0.32, 0.62, 0.32] }}
          transition={reduceMotion ? { duration: 0 } : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <svg width="100%" height="100%" viewBox="0 0 400 240" preserveAspectRatio="none">
            <defs>
              <radialGradient id={`${uid}-pedestal`} cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor={color} stopOpacity="0.85" />
                <stop offset="0.55" stopColor={color} stopOpacity="0.22" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="200" cy="126" rx="196" ry="106" fill={`url(#${uid}-pedestal)`} />
            <path d="M28 192 L372 192" stroke={color} strokeWidth="2" strokeOpacity="0.5" />
          </svg>
        </motion.div>
      </div>
    </div>
  );
}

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

function describeLine(line: readonly number[], t: Translator): string {
  const key = [...line].sort((a, b) => a - b).join(',');
  return t(LINE_LABEL_KEYS[key] ?? 'game.line.other');
}

const DIFFICULTY_KEY: Record<string, I18nKey> = {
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

function FinalOverlay({
  winner,
  mode,
  humanSide,
  difficulty,
  state,
  winningLine,
  lastMove,
  moveCount,
  startTime,
  lastResult,
  onRestart,
  onExit,
  reduceMotion,
  t,
}: {
  winner: 'P1' | 'P2' | null;
  mode: 'pvp' | 'pve' | 'cvc' | 'practice';
  humanSide: 'P1' | 'P2';
  difficulty: string;
  state: { board: readonly (null | 'P1' | 'P2')[] };
  winningLine: readonly number[] | null;
  lastMove: Move | null;
  moveCount: number;
  startTime: number;
  lastResult: { deltas: { xp: number; elo: number; coins: number }; leveledUp: boolean; unlockedAchievements: { icon: string; title: string }[] } | null;
  onRestart: () => void;
  onExit: () => void;
  reduceMotion: boolean;
  t: Translator;
}) {
  const isDraw = winner === null;
  const humanWon = (mode === 'pve' || mode === 'practice') && winner === humanSide;
  const humanLost = (mode === 'pve' || mode === 'practice') && winner !== null && winner !== humanSide;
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
    stats.push({ label: t('game.end.stat.difficulty'), value: t(DIFFICULTY_KEY[difficulty] ?? 'diff.medium') });
  }

  const rewards: EndReward[] | undefined = lastResult
    ? [
        { kind: 'xp', label: t('game.end.reward.xp'), amount: lastResult.deltas.xp },
        { kind: 'elo', label: t('game.end.reward.elo'), amount: lastResult.deltas.elo },
        { kind: 'coins', label: t('game.end.reward.coins'), amount: lastResult.deltas.coins },
      ]
    : undefined;

  const firstAchievement = lastResult?.unlockedAchievements[0];
  const note =
    winner && winningLine && winningLine.length === 3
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
      board={
        <Board
          board={state.board}
          selectedSquare={null}
          validTargets={[]}
          lastMove={lastMove}
          winningLine={winningLine}
          threatSquares={[]}
          onSquareClick={() => undefined}
          disabled
          size="sm"
        />
      }
      note={note}
      actions={[
        { label: t('game.play_again'), onClick: onRestart, tone: 'primary' },
        { label: t('game.exit'), onClick: onExit, tone: 'outline' },
      ]}
      reduceMotion={reduceMotion}
      confetti
    />
  );
}

function getStatusMessage(
  state: { status: string; currentPlayer: 'P1' | 'P2'; winner: 'P1' | 'P2' | null },
  mode: 'pvp' | 'pve' | 'cvc' | 'practice',
  humanSide: 'P1' | 'P2',
  isAiThinking: boolean,
  showThreats: boolean,
  currentThreats: Threat[],
  t: Translator,
): string {
  if (state.status === 'WIN_P1' || state.status === 'WIN_P2') {
    if (mode === 'pvp') return t('game.player_won', { n: state.winner === 'P1' ? 1 : 2 });
    if (mode === 'cvc') return t('result.win');
    return state.winner === humanSide ? t('game.win_status') : t('game.lose_status');
  }
  if (state.status === 'DRAW') return t('game.draw');
  if (mode === 'cvc') return isAiThinking ? t('game.ai_thinking') : 'IA vs IA';
  if (isAiThinking) return t('game.ai_thinking');
  const isHumanTurn = mode === 'pvp' || state.currentPlayer === humanSide;
  if (isHumanTurn) {
    if (showThreats && currentThreats.length > 0) return t('game.threat_warning');
    return t('game.your_turn');
  }
  return t('game.opponent_turn');
}
