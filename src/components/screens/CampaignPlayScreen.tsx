'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flag,
  Check,
  X,
  RefreshCw,
  ChevronRight,
  Target,
  Lightbulb,
  Trophy,
  Frown,
} from 'lucide-react';
import { useApp } from '@/store/app';
import { useGame } from '@/store/game';
import { useCampaign } from '@/store/campaign';
import { useProfile } from '@/store/profile';
import { getCampaignLevel, type CampaignLevel } from '@/lib/campaign';
import { isGameOver, type Square } from '@tira/engine';
import { Board } from '@/components/game/Board';
import { GameButton, GameCard } from '@/components/game/ui';
import { CocoDoMeioPopup } from '@/components/game/CocoDoMeioPopup';
import { isTrappedInMiddle } from '@/lib/cocoDoMeio';
import { playSound } from '@/lib/sound';
import { useI18n } from '@/lib/i18n/hook';
import type { I18nKey, I18nVars } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type ResultType = 'success' | 'failure' | null;
type Translator = (key: I18nKey, vars?: I18nVars) => string;

export function CampaignPlayScreen() {
  const { t } = useI18n();
  const back = useApp((s) => s.back);
  const navigate = useApp((s) => s.navigate);
  const campaignLevelId = useApp((s) => s.campaignLevelId);
  const completeLevel = useCampaign((s) => s.completeLevel);
  const recordAttempt = useCampaign((s) => s.recordAttempt);
  const addCoins = useProfile((s) => s.addCoins);

  const level = useMemo<CampaignLevel | null>(
    () => (campaignLevelId ? getCampaignLevel(campaignLevelId) : null),
    [campaignLevelId],
  );

  const game = useGame();

  const [result, setResult] = useState<ResultType>(null);
  const [showHint, setShowHint] = useState(false);
  const [resultComputed, setResultComputed] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  // Iniciar o nível no mount (key muda quando o nível muda, forçando remount)
  useEffect(() => {
    if (!level) return;
    game.startGame({
      mode: 'pve',
      difficulty: level.difficulty,
      humanSide: level.humanSide,
      showThreats: true,
      timePerTurn: 0,
    });
    // Usar microtask para evitar setState em effect
    Promise.resolve().then(() => setGameStarted(true));
  }, [level, game]);

  // Verificar objetivo quando o jogo termina — padrão "adjust state during render"
  const gameEnded = isGameOver(game.state);
  if (gameEnded && level && gameStarted && !resultComputed) {
    setResultComputed(true);
    recordAttempt(level.id);
    const success = checkObjective(level, game.state, game.moveCount);
    if (success) {
      setResult('success');
      completeLevel(level.id);
      addCoins(level.reward);
      playSound('win');
    } else {
      setResult('failure');
      playSound('error');
    }
  }

  const handleSquareClick = useCallback(
    (sq: Square) => {
      if (isGameOver(game.state)) return;
      if (game.state.currentPlayer !== game.humanSide) return;
      const cell = game.state.board[sq - 1];
      if (cell === game.state.currentPlayer) {
        game.selectSquare(sq);
      } else if (game.selectedSquare && game.validTargets.includes(sq)) {
        game.attemptMove(sq);
      }
    },
    [game],
  );

  const handleRestart = useCallback(() => {
    if (!level) return;
    setResult(null);
    setResultComputed(false);
    setGameStarted(false);
    game.startGame({
      mode: 'pve',
      difficulty: level.difficulty,
      humanSide: level.humanSide,
      showThreats: true,
      timePerTurn: 0,
    });
    Promise.resolve().then(() => setGameStarted(true));
  }, [level, game]);

  const handleNextLevel = () => {
    if (!level) return;
    const nextId = level.id + 1;
    const nextLevel = getCampaignLevel(nextId);
    if (nextLevel) {
      useApp.getState().setCampaignLevelId(nextId);
      // Force remount by navigating away and back, or just update the key
      navigate('campaign');
      setTimeout(() => {
        useApp.getState().setCampaignLevelId(nextId);
        useApp.getState().navigate('campaign-play');
      }, 50);
    } else {
      navigate('campaign');
    }
  };

  if (!level) {
    return (
      <div className="space-y-5 animate-slide-up pb-4">
        <GameCard className="p-8 text-center">
          <Flag className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-4">{t('campaign_play.none')}</p>
          <GameButton variant="p1" onClick={() => navigate('campaign')}>
            {t('campaign_play.back')}
          </GameButton>
        </GameCard>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background overflow-hidden min-h-screen-safe">
      <div className="pointer-events-none absolute inset-0 angolan-pattern opacity-30" />

      {/* Cabeçalho */}
      <header className="relative z-10 px-4 py-3 border-b border-border/40 bg-background/60 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={back}
            className="w-12 h-12 rounded-full bg-surface/60 flex items-center justify-center hover:bg-surface"
            aria-label="Voltar"
          >
            <ChevronRight className="w-5 h-5 rotate-180" />
          </button>
          <div className="text-center flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {t('campaign_play.level_of', {
                id: level.id,
                diff: t(`diff.${level.difficulty}`),
              })}
            </p>
            <p className="text-xs text-gold font-medium truncate">{level.title}</p>
          </div>
          <div className="w-12 h-12" />
        </div>
      </header>

      {/* Área principal */}
      <div className="relative z-10 flex-1 overflow-y-auto scrollbar-custom px-4 py-4">
        {/* Objetivo */}
        <GameCard className={cn('p-3 mb-4', result === 'success' && 'border-p1/40', result === 'failure' && 'border-p2/40')}>
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
              result === 'success' ? 'bg-p1/15 text-p1' :
              result === 'failure' ? 'bg-p2/15 text-p2' :
              'bg-gold/15 text-gold',
            )}>
              {result === 'success' ? <Check className="w-5 h-5" strokeWidth={3} /> :
               result === 'failure' ? <X className="w-5 h-5" strokeWidth={3} /> :
               <Target className="w-5 h-5" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                {t('campaign_play.objective')}
              </p>
              <p className="text-sm font-medium">{objectiveText(level, t)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground">{t('game.moves')}</p>
              <p className={cn(
                'font-display text-lg',
                level.objective.type === 'win_fast' && game.moveCount > (level.objective.maxMoves ?? 0)
                  ? 'text-p2'
                  : 'text-foreground',
              )}>
                {game.moveCount}
                {level.objective.maxMoves && `/${level.objective.maxMoves}`}
                {level.objective.minMoves && `/${level.objective.minMoves}`}
              </p>
            </div>
          </div>
        </GameCard>

        {/* Tabuleiro */}
        <div className="flex justify-center mb-4">
          <Board
            board={game.state.board}
            selectedSquare={game.selectedSquare}
            validTargets={game.validTargets}
            lastMove={game.lastMove}
            winningLine={game.winningLine}
            threatSquares={[]}
            onSquareClick={handleSquareClick}
            flipped={game.humanSide === 'P2'}
            disabled={game.state.currentPlayer !== game.humanSide}
            size="md"
          />
        </div>

        {/* Ações */}
        <div className="flex gap-2 max-w-md mx-auto">
          <GameButton
            variant="outline"
            className="flex-1"
            onClick={() => setShowHint((v) => !v)}
          >
            <Lightbulb className="w-4 h-4 mr-2" />
            {t('campaign_play.hint')}
          </GameButton>
          <GameButton
            variant="p2"
            className="flex-1"
            onClick={handleRestart}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('campaign_play.restart')}
          </GameButton>
        </div>

        {/* Dica */}
        <AnimatePresence>
          {showHint && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden max-w-md mx-auto mt-2"
            >
              <GameCard className="p-4 bg-gold/5 border-gold/30">
                <div className="flex gap-3">
                  <Lightbulb className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <p className="text-sm text-foreground">{level.hint}</p>
                </div>
              </GameCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* "Tira o coco do meio" — pop-ups animados (jogador da vez encurralado) */}
      <CocoDoMeioPopup
        active={!gameEnded && isTrappedInMiddle(game.state)}
        moveCount={game.moveCount}
      />

      {/* Overlay de resultado */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto overflow-x-hidden bg-background/95 backdrop-blur-sm p-3 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.8, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="w-full max-w-[420px] my-auto"
            >
              <GameCard className={cn('p-5 text-center', result === 'success' ? 'border-p1/40' : 'border-p2/40')} glow={result === 'success' ? 'gold' : null}>
                <div className="flex items-center gap-3 mb-3 text-left">
                  <div
                    className={cn(
                      'w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center',
                      result === 'success' ? 'bg-gold/15 text-gold' : 'bg-p2/15 text-p2',
                    )}
                  >
                    {result === 'success' ? <Trophy className="w-7 h-7" /> : <Frown className="w-7 h-7" />}
                  </div>
                  <div className="min-w-0">
                    <h2 className={cn(
                      'font-display text-3xl leading-none tracking-wide',
                      result === 'success' ? 'text-p1 text-glow-gold' : 'text-p2',
                    )}>
                      {result === 'success' ? t('campaign_play.complete') : t('campaign_play.fail')}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      {result === 'success'
                        ? t('campaign_play.reward_line', { reward: level.reward })
                        : t('campaign_play.fail.desc')}
                    </p>
                  </div>
                </div>

                {/* Tabuleiro REAL da posição final */}
                <div className="rounded-xl border border-border/60 bg-surface-2/60 p-3">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                    {game.winningLine && game.winningLine.length === 3
                      ? t('game.end.board_win')
                      : t('game.end.board_final')}
                  </p>
                  <div className="flex justify-center">
                    <Board
                      board={game.state.board}
                      selectedSquare={null}
                      validTargets={[]}
                      lastMove={game.lastMove}
                      winningLine={game.winningLine}
                      threatSquares={[]}
                      onSquareClick={() => undefined}
                      disabled
                      size="sm"
                    />
                  </div>
                </div>

                <p className="mt-3 mb-4 text-xs text-muted-foreground">
                  {game.lastMove
                    ? t('game.end.last_move', {
                        from: game.lastMove.from,
                        to: game.lastMove.to,
                      })
                    : t('game.end.no_line')}
                </p>

                <div className="space-y-2">
                  {result === 'success' ? (
                    <>
                      <GameButton variant="p1" className="w-full" onClick={handleNextLevel}>
                        <ChevronRight className="w-4 h-4 mr-2" />
                        {getCampaignLevel(level.id + 1)
                          ? t('campaign_play.next')
                          : t('campaign_play.finish')}
                      </GameButton>
                      <GameButton variant="outline" className="w-full" onClick={handleRestart}>
                        <RefreshCw className="w-4 h-4 mr-2" />
                        {t('campaign_play.again')}
                      </GameButton>
                    </>
                  ) : (
                    <>
                      <GameButton variant="p1" className="w-full" onClick={handleRestart}>
                        <RefreshCw className="w-4 h-4 mr-2" />
                        {t('campaign_play.retry')}
                      </GameButton>
                      <GameButton variant="outline" className="w-full" onClick={() => navigate('campaign')}>
                        {t('campaign_play.back')}
                      </GameButton>
                    </>
                  )}
                </div>
              </GameCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function checkObjective(
  level: CampaignLevel,
  state: { winner: 'P1' | 'P2' | null; status: string },
  moveCount: number,
): boolean {
  const { objective, humanSide } = level;
  const humanWon = state.winner === humanSide;

  if (objective.type === 'win') {
    return humanWon;
  }
  if (objective.type === 'win_fast') {
    return humanWon && moveCount <= (objective.maxMoves ?? 0);
  }
  if (objective.type === 'survive') {
    return (state.status !== 'PLAYER_1_TURN' && state.status !== 'PLAYER_2_TURN') || humanWon;
  }
  return false;
}

function objectiveText(level: CampaignLevel, t: Translator): string {
  const { objective } = level;
  if (objective.type === 'win') return t('campaign_play.obj.win');
  if (objective.type === 'win_fast') {
    return t('campaign_play.obj.win_fast', { n: objective.maxMoves ?? 0 });
  }
  if (objective.type === 'survive') {
    return t('campaign_play.obj.survive', { n: objective.minMoves ?? 0 });
  }
  return t('campaign_play.obj.win');
}
