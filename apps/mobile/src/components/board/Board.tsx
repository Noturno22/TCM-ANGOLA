/**
 * Tira o Cocó do Meio — Tabuleiro nativo (React Native)
 *
 * Tabuleiro renderizado a partir dos assets PNG do catálogo `boardSkins.ts`:
 *  - fundo e peças: skin escolhida em Definições / ecrã offline (persistida)
 *  - âncoras das casas = interseções das linhas do PNG, medidas por
 *    pixel-scanning e calibradas com `referencia.png`
 *
 * Camadas: imagem de fundo → Svg de estados (tint/anéis/pontos) → camada de
 * toque (9 Pressable) → peças PNG (com animação da última jogada, port do
 * Board web: animMove 260ms + timeout 300ms).
 *
 * RENDER PURO do `GameState` — nunca reimplementa regras (regra de ouro:
 * packages/engine). API `BoardProps` intacta (10 ecrãs usam o componente).
 */
import { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image as RNImage, Pressable, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import { Circle, Defs, RadialGradient, Stop, Svg } from 'react-native-svg';
import type { Cell, GameState, Move, PlayerId, Square, Threat } from '@tira/engine';
import { boardGeometry, colors, squarePosition } from '@tira/design-tokens';
import { getBoardSkin, getPieceSkin, type BoardSkin } from '@/lib/boardSkins';
import { useAppearance } from '@/store/appearance';
import { useSettings } from '@/store/settings';

export interface BoardProps {
  /** Estado real do motor (`@tira/engine`) — o tabuleiro só o visualiza. */
  state: GameState;
  /** Casa selecionada (1–9), se alguma. */
  selectedSquare?: Square | null;
  /** Movimentos legais do jogador atual (ex.: `getLegalMoves(state)`). */
  legalMoves?: readonly Move[];
  /** Última jogada aplicada (realça origem tracejada + anima destino). */
  lastMove?: Move | null;
  /** Ameaças ativas (ex.: `getThreats(state, player)`). */
  threats?: readonly Threat[];
  /** Inverter a perspetiva (peças do jogador de baixo). */
  flipped?: boolean;
  /** Símbolos já vêm gravados no PNG — mantido por API. */
  showSymbols?: boolean;
  /** Preset sm/md/lg (largura do tabuleiro em dp) ou largura numérica em dp. */
  size?: 'sm' | 'md' | 'lg' | number;
  /** Toco numa casa. Sem esta prop o tabuleiro é puramente estático. */
  onSquarePress?: (square: Square) => void;
  testID?: string;
}

const ORDER: readonly Square[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Centro da esfera, fração da altura da peça medida da base. */
const SPHERE_DY = 0.775;
/** Raio da esfera (com halo) como fração da largura da peça. */
const SPHERE_R_FRAC = 0.42;

function gridSizeFor(size: 'sm' | 'md' | 'lg' | number): number {
  if (typeof size === 'number') return size;
  return boardGeometry.gridSizePresets[size];
}

/** Casa → ponto de interseção no tabuleiro (frações → dp). */
function squarePoint(
  square: Square,
  flipped: boolean,
  width: number,
  height: number,
  skin: BoardSkin,
): { row: number; col: number; x: number; y: number } {
  const display = flipped ? square : ((10 - square) as Square);
  const { row, col } = squarePosition[display];
  return { row, col, x: skin.colFx[row][col] * width, y: skin.rowFy[row] * height };
}

/** Rótulo de acessibilidade — igual à lógica do Board.tsx web. */
function cellLabel(
  square: Square,
  cell: Cell,
  isSelected: boolean,
  isValidTarget: boolean,
): string {
  const pos = square === boardGeometry.centerSquare ? 'centro' : `casa ${square}`;
  if (cell) {
    const owner = cell === 'P1' ? 'Jogador 1' : 'Jogador 2';
    return `${pos}, ${owner}${isSelected ? ', selecionada' : ''}`;
  }
  return `${pos}, vazia${isValidTarget ? ', destino válido' : ''}`;
}

export const Board = memo(function Board({
  state,
  selectedSquare = null,
  legalMoves = [],
  lastMove = null,
  threats = [],
  flipped = false,
  size = 'md',
  onSquarePress,
  testID,
}: BoardProps) {
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const boardSkinId = useAppearance((s) => s.boardSkinId);
  const pieceSkinId = useAppearance((s) => s.pieceSkinId);
  const boardSkin = useMemo(() => getBoardSkin(boardSkinId), [boardSkinId]);
  const pieceSkin = useMemo(() => getPieceSkin(pieceSkinId), [pieceSkinId]);
  const board = state.board;
  const winLine = state.winningLine;

  useEffect(() => {
    const sources = [boardSkin.source, pieceSkin.p1, pieceSkin.p2];
    for (const src of sources) {
      const uri = RNImage.resolveAssetSource(src)?.uri;
      if (uri) Image.prefetch(uri).catch(() => undefined);
    }
  }, [boardSkin.source, pieceSkin.p1, pieceSkin.p2]);

  const boardW = boardSkin.width;
  const boardH = boardSkin.height;
  const rowFy = boardSkin.rowFy;
  const colFx = boardSkin.colFx;
  const pieceBaseDy = boardSkin.pieceBaseDy;
  const pieceWFrac = boardSkin.pieceWidthFrac;
  const standMidDy = pieceBaseDy / 2;
  const pieceAspect = pieceSkin.aspect;
  const pieceSrc = { P1: pieceSkin.p1, P2: pieceSkin.p2 };

  /** Largura pedida pelo ecrã — o tabuleiro encolhe se o contentor for menor. */
  const preferred = gridSizeFor(size);
  const [containerW, setContainerW] = useState<number | null>(null);
  const total = containerW == null ? preferred : Math.min(preferred, containerW);
  const height = Math.round((total * boardH) / boardW);

  /** Encaixa ao contentor (largura medida no layout — nunca transborda). */
  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    // Evento transiente de largura 0 (ex.: contentor ainda a medir) não pode
    // colapsar o tabuleiro para 0×0 — igual ao guard do Board web.
    if (w > 0) setContainerW((prev) => (prev != null && Math.abs(prev - w) < 0.5 ? prev : w));
  };

  const validTargets: readonly Square[] =
    selectedSquare == null
      ? []
      : legalMoves.filter((m) => m.from === selectedSquare).map((m) => m.to);
  const threatSquares: readonly Square[] = threats.map((t) => t.to);

  const isWinCell = (sq: number) => winLine?.includes(sq as Square) ?? false;
  const isValidTarget = (sq: number) => validTargets.includes(sq as Square);
  const isThreat = (sq: number) =>
    !isValidTarget(sq) && threatSquares.includes(sq as Square);

  /* Animação da última jogada (port do web: from → to, 260ms / fim 300ms) */
  const [animMove, setAnimMove] = useState<{
    from: Square;
    to: Square;
    player: PlayerId;
  } | null>(null);
  const [animProgress] = useState(() => new Animated.Value(0));

  /**
   * Assinatura monotónica da jogada: `state.moveCount` só aumenta em
   * `applyMove` (motor puro), por isso a assinatura só muda quando há uma
   * jogada nova real. Hidratação persistida, re-renders e novas
   * identidades de `board`/`lastMove` mantêm-na igual e não animam.
   * Inicializada no 1.º render (lazy `useState`) para a hidratação não
   * animar — sem ler/escrever `ref.current` durante o render.
   */
  const lastMoveFrom = lastMove?.from ?? null;
  const lastMoveTo = lastMove?.to ?? null;
  const lastMovePlayer = lastMoveTo ? board[lastMoveTo - 1] : null;
  const moveSignature =
    lastMoveFrom !== null && lastMoveTo !== null && lastMovePlayer
      ? `${state.moveCount}:${lastMoveFrom}:${lastMoveTo}:${lastMovePlayer}`
      : null;
  const prevMoveSignature = useRef(moveSignature);

  /**
   * As deps são valores primitivos derivados de `lastMove`/`board`: uma
   * identidade nova com a mesma jogada não reexecuta o efeito (o cleanup
   * pararia a animação em curso). A assinatura anterior vive num ref
   * atualizado apenas dentro do efeito, para não provocar uma reexecução
   * que mataria a animação recém-arrancada.
   */
  useEffect(() => {
    if (reduceMotion) {
      // Bloqueada enquanto ligada; o guarda não consome a assinatura para
      // que desligar volte a animar a jogada mais recente (como dantes).
      setAnimMove(null);
      return;
    }
    if (moveSignature === prevMoveSignature.current) return; // sem jogada nova
    prevMoveSignature.current = moveSignature;
    if (lastMoveFrom === null || lastMoveTo === null || !lastMovePlayer) {
      setAnimMove(null);
      return;
    }
    animProgress.setValue(0);
    setAnimMove({ from: lastMoveFrom, to: lastMoveTo, player: lastMovePlayer });
    const anim = Animated.timing(animProgress, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    });
    anim.start();
    const timer = setTimeout(() => setAnimMove(null), 300);
    return () => {
      anim.stop();
      clearTimeout(timer);
    };
  }, [animProgress, lastMoveFrom, lastMovePlayer, lastMoveTo, moveSignature, reduceMotion]);

  const pieceW = pieceWFrac * total;
  const cellSize = total / boardGeometry.gridSize;
  /** Bandas verticais de toque (meios entre linhas + extremos). */
  const rowBands = [
    0,
    (rowFy[0] + rowFy[1]) / 2,
    (rowFy[1] + rowFy[2]) / 2,
    1,
  ];

  const cellRect = (row: number, col: number) => {
    const fx = colFx[row];
    const left = (col === 0 ? 0 : (fx[col - 1] + fx[col]) / 2) * total;
    const right = (col === 2 ? 1 : (fx[col] + fx[col + 1]) / 2) * total;
    const top = rowBands[row] * height;
    const bottom = rowBands[row + 1] * height;
    return { left, top, width: right - left, height: bottom - top };
  };

  const animRect = animMove
    ? (() => {
        const fp = squarePoint(animMove.from, flipped, total, height, boardSkin);
        const tp = squarePoint(animMove.to, flipped, total, height, boardSkin);
        const fBase = (rowFy[fp.row] + pieceBaseDy) * height;
        const tBase = (rowFy[tp.row] + pieceBaseDy) * height;
        return {
          left: fp.x - pieceW / 2,
          top: fBase - pieceAspect[animMove.player] * pieceW,
          width: pieceW,
          height: pieceAspect[animMove.player] * pieceW,
          dx: tp.x - fp.x,
          dy: tBase - fBase,
        };
      })()
    : null;

  return (
    <View
      accessibilityLabel="Tabuleiro de Tira o Cocó do Meio, 3 por 3 casas"
      testID={testID}
      collapsable={false}
      onLayout={handleLayout}
      style={{ alignSelf: 'stretch', alignItems: 'center' }}
    >
      <View style={{ width: total, height }}>
        {/* 1. Fundo — Tabuleiro.png */}
        <Image
          source={boardSkin.source}
          contentFit="fill"
          cachePolicy="memory-disk"
          transition={0}
          style={{ position: 'absolute', left: 0, top: 0, width: total, height }}
        />

        {/* 2. Estados visuais (camada transparente sobre o fundo) */}
        <Svg
          pointerEvents="none"
          width={total}
          height={height}
          style={{ position: 'absolute', left: 0, top: 0 }}
        >
          <Defs>
            <RadialGradient id="tira-tint-sel" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={colors.gold} stopOpacity="0.14" />
              <Stop offset="0.6" stopColor={colors.gold} stopOpacity="0.07" />
              <Stop offset="1" stopColor={colors.gold} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="tira-tint-win" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={colors.gold} stopOpacity="0.16" />
              <Stop offset="0.6" stopColor={colors.gold} stopOpacity="0.08" />
              <Stop offset="1" stopColor={colors.gold} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="tira-tint-threat" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={colors.p2} stopOpacity="0.1" />
              <Stop offset="0.6" stopColor={colors.p2} stopOpacity="0.05" />
              <Stop offset="1" stopColor={colors.p2} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="tira-win-glow" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#F2B01E" stopOpacity="0" />
              <Stop offset="0.55" stopColor="#F2B01E" stopOpacity="0" />
              <Stop offset="0.63" stopColor="#F2B01E" stopOpacity="0.55" />
              <Stop offset="0.7" stopColor="#F2B01E" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#F2B01E" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {ORDER.map((square) => {
            const cell = board[square - 1];
            const p = squarePoint(square, flipped, total, height, boardSkin);

            const isSelected = selectedSquare === square;
            const isValid = isValidTarget(square);
            const isWin = isWinCell(square);
            const isThreatSq = isThreat(square);
            const isFromLast = lastMove?.from === square;

            // Prioridade idêntica ao cn() do web: ameaça > vitória > seleção
            const tint = isThreatSq
              ? 'url(#tira-tint-threat)'
              : isWin
                ? 'url(#tira-tint-win)'
                : isSelected
                  ? 'url(#tira-tint-sel)'
                  : null;

            const standY = p.y + standMidDy * height;
            const baseY = (rowFy[p.row] + pieceBaseDy) * height;
            const ph = pieceAspect[cell ?? 'P1'] * pieceW;
            const sphereY = baseY - SPHERE_DY * ph;
            const dashR = ((1 - 2 * boardGeometry.markerInset) / 2) * cellSize;
            const glowR = 0.3 * cellSize;
            const tintR = 0.33 * cellSize;

            return (
              <Fragment key={square}>
                {tint && <Circle cx={p.x} cy={standY} r={tintR} fill={tint} />}
                {isWin && (
                  <Circle
                    cx={p.x}
                    cy={standY}
                    r={glowR}
                    fill="url(#tira-win-glow)"
                    opacity={0.7}
                  />
                )}
                {isSelected && cell && (
                  <Circle
                    cx={p.x}
                    cy={sphereY}
                    r={SPHERE_R_FRAC * pieceW}
                    fill="none"
                    stroke={colors.gold}
                    strokeWidth={boardGeometry.ringStroke}
                  />
                )}
                {isValid && !cell && (
                  <Circle
                    cx={p.x}
                    cy={p.y}
                    r={boardGeometry.validDotSize / 2}
                    fill={colors.boardValidDot}
                    opacity={1}
                  />
                )}
                {isFromLast && !cell && (
                  <Circle
                    cx={p.x}
                    cy={p.y}
                    r={dashR}
                    fill="none"
                    stroke={colors.boardLastMoveDash}
                    strokeWidth={boardGeometry.markerStroke}
                    strokeDasharray="4 4"
                  />
                )}
              </Fragment>
            );
          })}
        </Svg>

        {/* 3. Camada de toque — 9 casas */}
        {onSquarePress
          ? ORDER.map((square) => {
              const cell = board[square - 1];
              const p = squarePoint(square, flipped, total, height, boardSkin);
              const isSelected = selectedSquare === square;
              const isValid = isValidTarget(square);
              return (
                <Pressable
                  key={square}
                  onPress={() => onSquarePress(square)}
                  accessibilityRole="button"
                  accessibilityLabel={cellLabel(square, cell, isSelected, isValid)}
                  testID={testID ? `${testID}-sq-${square}` : undefined}
                  style={{
                    position: 'absolute',
                    ...cellRect(p.row, p.col),
                    backgroundColor: 'transparent',
                  }}
                />
              );
            })
          : null}

        {/* 4. Peças PNG (camada não-interativa por cima da toque) */}
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, width: total, height }}
        >
          {ORDER.map((square) => {
            const cell = board[square - 1];
            if (!cell) return null;
            if (animMove && animMove.to === square) return null;
            const p = squarePoint(square, flipped, total, height, boardSkin);
            const isSelected = selectedSquare === square;
            const isWin = isWinCell(square);
            const isToLast = lastMove?.to === square;
            const scale =
              isSelected || isWin
                ? boardGeometry.winningPieceScale
                : isToLast
                  ? boardGeometry.lastMovedPieceScale
                  : 1;
            const ph = pieceAspect[cell] * pieceW;
            const baseY = (rowFy[p.row] + pieceBaseDy) * height;
            return (
              <Image
                key={square}
                source={pieceSrc[cell]}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={0}
                style={{
                  position: 'absolute',
                  left: p.x - pieceW / 2,
                  top: baseY - ph,
                  width: pieceW,
                  height: ph,
                  transform: [{ scale }],
                }}
              />
            );
          })}

          {/* 5. Peça em movimento (animação da última jogada) */}
          {animMove && animRect ? (
            <Animated.Image
              key="anim-piece"
              source={pieceSrc[animMove.player]}
              resizeMode="contain"
              style={{
                position: 'absolute',
                left: animRect.left,
                top: animRect.top,
                width: animRect.width,
                height: animRect.height,
                transform: [
                  {
                    translateX: animProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, animRect.dx],
                    }),
                  },
                  {
                    translateY: animProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, animRect.dy],
                    }),
                  },
                ],
              }}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
});
