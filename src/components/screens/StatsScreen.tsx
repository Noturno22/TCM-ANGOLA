'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Trophy, Target, Clock, BarChart3, Zap, Flame } from 'lucide-react';
import { useApp } from '@/store/app';
import { useProfile, type MatchRecord } from '@/store/profile';
import { GameCard, GameButton, SectionTitle } from '@/components/game/ui';
import { cn } from '@/lib/utils';

export function StatsScreen() {
  const profile = useProfile();

  // Derivar dados para gráficos a partir do histórico de partidas
  const stats = useMemo(() => computeStats(profile.matches), [profile.matches]);

  // Se não há partidas, mostrar empty state
  if (profile.matches.length === 0) {
    return (
      <div className="space-y-5 animate-slide-up pb-4">
        <GameCard className="p-8 text-center">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
          <h2 className="font-display text-xl mb-2">Sem dados ainda</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Joga algumas partidas para veres as tuas estatísticas e gráficos de progresso.
          </p>
          <GameButton variant="p1" onClick={() => useApp.getState().navigate('offline-select')}>
            Jogar agora
          </GameButton>
        </GameCard>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-slide-up pb-4">
      {/* Resumo geral */}
      <GameCard className="p-4" glow="gold">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gold/15 flex items-center justify-center">
            <Trophy className="w-7 h-7 text-gold" />
          </div>
          <div className="flex-1">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Resumo total</p>
            <p className="font-display text-2xl">{profile.totalMatches} partidas</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Taxa vitória</p>
            <p className="font-display text-2xl text-p1">{stats.winRate}%</p>
          </div>
        </div>
      </GameCard>

      <div className="grid gap-4 lg:grid-cols-2">
      {/* Gráfico de XP ao longo do tempo */}
      <GameCard className="p-4">
        <SectionTitle title="Progresso de XP" />
        <XpChart data={stats.xpCurve} />
        <div className="flex justify-between text-[10px] text-muted-foreground mt-2">
          <span>Início</span>
          <span className="text-gold">{profile.xp.toLocaleString('pt-PT')} XP total</span>
          <span>Agora</span>
        </div>
      </GameCard>

      {/* Donut de resultados */}
      <GameCard className="p-4">
        <SectionTitle title="Resultados" />
        <div className="flex items-center gap-6">
          <ResultsDonut
            wins={profile.wins}
            losses={profile.losses}
            draws={profile.draws}
          />
          <div className="flex-1 space-y-2">
            <ResultRow label="Vitórias" value={profile.wins} total={profile.totalMatches} color="text-p1" bg="bg-p1" />
            <ResultRow label="Derrotas" value={profile.losses} total={profile.totalMatches} color="text-p2" bg="bg-p2" />
            <ResultRow label="Empates" value={profile.draws} total={profile.totalMatches} color="text-muted-foreground" bg="bg-muted-foreground" />
          </div>
        </div>
      </GameCard>

      </div>

      <div className="grid gap-4 lg:grid-cols-2">
      {/* Por dificuldade */}
      <GameCard className="p-4">
        <SectionTitle title="Por dificuldade da IA" />
        <div className="space-y-3">
          {stats.byDifficulty.map((d) => (
            <DifficultyBar key={d.difficulty} {...d} />
          ))}
        </div>
      </GameCard>

      {/* Atividade — últimos 7 dias */}
      <GameCard className="p-4">
        <SectionTitle
          title="Atividade (7 dias)"
          action={
            <div className="flex gap-3 text-[10px]">
              <span className="text-p1">{stats.activeDays} dias ativos</span>
              <span className="text-gold flex items-center gap-0.5"><Flame className="w-3 h-3" />{stats.currentStreakDays}d streak</span>
            </div>
          }
        />
        <DailyChart data={stats.last7Days} />
        <div className="flex justify-center gap-4 text-[10px] text-muted-foreground mt-3">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-p1" /> Vitórias</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-muted-foreground" /> Empates</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-p2" /> Derrotas</span>
        </div>
      </GameCard>

      </div>

      {/* Heatmap de atividade mensal (últimas 12 semanas) */}
      <GameCard className="p-4">
        <SectionTitle title="Atividade (12 semanas)" />
        <p className="text-[10px] text-muted-foreground mb-3">
          Cada quadrado é um dia. Mais escuro = mais partidas.
        </p>
        <ActivityHeatmap matches={profile.matches} />
      </GameCard>

      {/* Tempo de jogo */}
      <div className="grid grid-cols-2 gap-3">
        <GameCard className="p-4 text-center">
          <Clock className="w-5 h-5 mx-auto mb-1 text-muted-foreground" />
          <div className="font-display text-2xl text-foreground">
            {formatDuration(stats.totalDuration)}
          </div>
          <div className="text-[10px] text-muted-foreground uppercase">Tempo total</div>
        </GameCard>
        <GameCard className="p-4 text-center">
          <Zap className="w-5 h-5 mx-auto mb-1 text-gold" />
          <div className="font-display text-2xl text-gold">
            {stats.avgMoves > 0 ? Math.round(stats.avgMoves) : 0}
          </div>
          <div className="text-[10px] text-muted-foreground uppercase">Jogadas/partida</div>
        </GameCard>
      </div>

      {/* Recorde */}
      <GameCard className="p-4">
        <SectionTitle title="Recordes" />
        <div className="space-y-2">
          <RecoreRow
            icon={<TrendingUp className="w-4 h-4" />}
            label="Melhor sequência"
            value={`${profile.bestStreak} vitórias`}
          />
          <RecoreRow
            icon={<Clock className="w-4 h-4" />}
            label="Partida mais rápida"
            value={stats.fastestMatch ? `${stats.fastestMatch}s` : '—'}
          />
          <RecoreRow
            icon={<Target className="w-4 h-4" />}
            label="Menos jogadas para vencer"
            value={stats.fewestMovesWin ? `${stats.fewestMovesWin} jogadas` : '—'}
          />
          <RecoreRow
            icon={<Trophy className="w-4 h-4" />}
            label="Conquistas desbloqueadas"
            value={`${profile.achievements.filter((a) => a.unlockedAt).length} / ${profile.achievements.length}`}
          />
        </div>
      </GameCard>
    </div>
  );
}

// ============ Gráfico de XP (linha/área SVG) ============
function XpChart({ data }: { data: number[] }) {
  if (data.length < 2) {
    return (
      <div className="h-32 flex items-center justify-center text-xs text-muted-foreground">
        Joga mais {2 - data.length} partida(s) para veres o gráfico.
      </div>
    );
  }
  const W = 300;
  const H = 100;
  const pad = 10;
  const max = data[data.length - 1] || 1;
  const min = data[0];
  const range = Math.max(1, max - min);
  const step = (W - pad * 2) / (data.length - 1);
  const points = data.map((v, i) => {
    const x = pad + i * step;
    const y = H - pad - ((v - min) / range) * (H - pad * 2);
    return [x, y];
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]},${p[1]}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1][0]},${H - pad} L ${points[0][0]},${H - pad} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-32" role="img" aria-label="Gráfico de progresso de XP">
      <defs>
        <linearGradient id="xpGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--p1)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--p1)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Linhas de grade */}
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={pad}
          y1={pad + f * (H - pad * 2)}
          x2={W - pad}
          y2={pad + f * (H - pad * 2)}
          stroke="var(--border)"
          strokeWidth="0.5"
          strokeDasharray="2 2"
        />
      ))}
      {/* Área */}
      <motion.path
        d={areaPath}
        fill="url(#xpGradient)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      />
      {/* Linha */}
      <motion.path
        d={linePath}
        fill="none"
        stroke="var(--p1)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
      {/* Pontos */}
      {points.map((p, i) => (
        <motion.circle
          key={i}
          cx={p[0]}
          cy={p[1]}
          r={i === points.length - 1 ? 4 : 2}
          fill={i === points.length - 1 ? 'var(--gold)' : 'var(--p1)'}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3 + i * 0.05 }}
        />
      ))}
    </svg>
  );
}

// ============ Donut de resultados ============
function ResultsDonut({ wins, losses, draws }: { wins: number; losses: number; draws: number }) {
  const total = wins + losses + draws;
  const R = 50;
  const C = 2 * Math.PI * R;
  const winPct = total > 0 ? (wins / total) * C : 0;
  const lossPct = total > 0 ? (losses / total) * C : 0;
  const drawPct = total > 0 ? (draws / total) * C : 0;

  return (
    <svg viewBox="0 0 130 130" className="w-32 h-32" role="img" aria-label={`Resultados: ${wins} vitórias, ${losses} derrotas, ${draws} empates`}>
      <circle cx="65" cy="65" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="14" />
      <motion.circle
        cx="65"
        cy="65"
        r={R}
        fill="none"
        stroke="var(--p1)"
        strokeWidth="14"
        strokeDasharray={`${winPct} ${C - winPct}`}
        strokeDashoffset={C * 0.25}
        transform="rotate(-90 65 65)"
        initial={{ strokeDasharray: `0 ${C}` }}
        animate={{ strokeDasharray: `${winPct} ${C - winPct}` }}
        transition={{ duration: 0.6 }}
      />
      <motion.circle
        cx="65"
        cy="65"
        r={R}
        fill="none"
        stroke="var(--p2)"
        strokeWidth="14"
        strokeDasharray={`${lossPct} ${C - lossPct}`}
        strokeDashoffset={C * 0.25 - winPct}
        transform="rotate(-90 65 65)"
        initial={{ strokeDasharray: `0 ${C}` }}
        animate={{ strokeDasharray: `${lossPct} ${C - lossPct}` }}
        transition={{ duration: 0.6, delay: 0.2 }}
      />
      <motion.circle
        cx="65"
        cy="65"
        r={R}
        fill="none"
        stroke="var(--muted-foreground)"
        strokeWidth="14"
        strokeDasharray={`${drawPct} ${C - drawPct}`}
        strokeDashoffset={C * 0.25 - winPct - lossPct}
        transform="rotate(-90 65 65)"
        initial={{ strokeDasharray: `0 ${C}` }}
        animate={{ strokeDasharray: `${drawPct} ${C - drawPct}` }}
        transition={{ duration: 0.6, delay: 0.4 }}
      />
      <text x="65" y="60" textAnchor="middle" className="font-display fill-foreground" fontSize="22">
        {total}
      </text>
      <text x="65" y="78" textAnchor="middle" className="fill-muted-foreground" fontSize="9">
        partidas
      </text>
    </svg>
  );
}

function ResultRow({ label, value, total, color, bg }: { label: string; value: number; total: number; color: string; bg: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className={color}>{label}</span>
        <span className="text-muted-foreground">{value} ({Math.round(pct)}%)</span>
      </div>
      <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
        <motion.div
          className={cn('h-full rounded-full', bg)}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6 }}
        />
      </div>
    </div>
  );
}

function DifficultyBar({
  difficulty,
  total,
  wins,
  losses,
  draws,
}: {
  difficulty: string;
  total: number;
  wins: number;
  losses: number;
  draws: number;
}) {
  const winPct = total > 0 ? (wins / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="font-medium">{difficulty}</span>
        <span className="text-muted-foreground">{total} partidas • {Math.round(winPct)}% vitória</span>
      </div>
      <div className="h-3 rounded-full bg-surface-2 overflow-hidden flex">
        {wins > 0 && (
          <motion.div
            className="h-full bg-p1"
            initial={{ width: 0 }}
            animate={{ width: `${(wins / total) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        )}
        {draws > 0 && (
          <motion.div
            className="h-full bg-muted-foreground"
            initial={{ width: 0 }}
            animate={{ width: `${(draws / total) * 100}%` }}
            transition={{ duration: 0.5, delay: 0.1 }}
          />
        )}
        {losses > 0 && (
          <motion.div
            className="h-full bg-p2"
            initial={{ width: 0 }}
            animate={{ width: `${(losses / total) * 100}%` }}
            transition={{ duration: 0.5, delay: 0.2 }}
          />
        )}
      </div>
    </div>
  );
}

function RecoreRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-muted-foreground">{icon}</span>
      <span className="text-sm flex-1">{label}</span>
      <span className="text-sm font-semibold text-gold">{value}</span>
    </div>
  );
}

// ============ Heatmap de atividade (12 semanas tipo GitHub) ============
function ActivityHeatmap({ matches }: { matches: MatchRecord[] }) {
  const WEEKS = 12;
  const DAYS = 7; // Seg-Dom
  // Construir grid de datas: 12 semanas × 7 dias, começando há 11 semanas (segunda-feira)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Encontrar a segunda-feira mais recente
  const dayOfWeek = (today.getDay() + 6) % 7; // 0 = segunda, 6 = domingo
  const startMonday = new Date(today);
  startMonday.setDate(today.getDate() - dayOfWeek - (WEEKS - 1) * 7);

  // Contar partidas por dia
  const dayMap = new Map<string, number>();
  for (const m of matches) {
    const dateStr = m.date.slice(0, 10);
    dayMap.set(dateStr, (dayMap.get(dateStr) ?? 0) + 1);
  }

  // Construir grid: semanas como colunas, dias como linhas
  const grid: { date: string; count: number }[][] = [];
  for (let d = 0; d < DAYS; d++) {
    grid[d] = [];
    for (let w = 0; w < WEEKS; w++) {
      const date = new Date(startMonday);
      date.setDate(startMonday.getDate() + w * 7 + d);
      const dateStr = date.toISOString().slice(0, 10);
      grid[d][w] = { date: dateStr, count: dayMap.get(dateStr) ?? 0 };
    }
  }

  const dayLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const monthLabels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  // Encontrar o máximo para escala de cor
  const maxCount = Math.max(1, ...grid.flat().map((c) => c.count));

  // Labels dos meses (uma vez por coluna onde o mês muda)
  const monthCols: { col: number; label: string }[] = [];
  let lastMonth = -1;
  for (let w = 0; w < WEEKS; w++) {
    const date = new Date(startMonday);
    date.setDate(startMonday.getDate() + w * 7);
    const month = date.getMonth();
    if (month !== lastMonth) {
      monthCols.push({ col: w, label: monthLabels[month] });
      lastMonth = month;
    }
  }

  return (
    <div className="overflow-x-auto scrollbar-custom">
          <div className="min-w-[240px] sm:min-w-[280px] lg:min-w-[640px]">
        {/* Labels dos meses */}
        <div className="flex gap-[3px] lg:gap-[4px] mb-1 ml-7">
          {Array.from({ length: WEEKS }).map((_, w) => {
            const ml = monthCols.find((m) => m.col === w);
            return (
              <div key={w} className="w-[10px] text-[8px] text-muted-foreground">
                {ml ? ml.label : ''}
              </div>
            );
          })}
        </div>
        <div className="flex gap-1">
          {/* Labels dos dias */}
          <div className="flex flex-col gap-[3px] lg:gap-[4px] mr-1">
            {dayLabels.map((label, d) => (
              <div key={d} className="h-[10px] text-[8px] text-muted-foreground leading-[10px]">
                {d % 2 === 0 ? label : ''}
              </div>
            ))}
          </div>
          {/* Grid de quadrados */}
          <div className="flex gap-[3px] lg:gap-[4px]">
            {Array.from({ length: WEEKS }).map((_, w) => (
              <div key={w} className="flex flex-col gap-[3px] lg:gap-[4px]">
                {Array.from({ length: DAYS }).map((_, d) => {
                  const cell = grid[d][w];
                  const intensity = cell.count / maxCount;
                  return (
                    <motion.div
                      key={d}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: (w * 7 + d) * 0.005, duration: 0.2 }}
                      className="w-[10px] h-[10px] rounded-sm lg:h-[14px] lg:w-[14px]"
                      style={{
                        backgroundColor: cell.count === 0
                          ? 'var(--surface-2)'
                          : intensity > 0.66
                            ? 'var(--p1)'
                            : intensity > 0.33
                              ? 'oklch(0.55 0.14 152)'
                              : 'oklch(0.4 0.1 152)',
                      }}
                      title={`${cell.date}: ${cell.count} partida(s)`}
                      role="img"
                      aria-label={`${cell.date}: ${cell.count} partidas`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        {/* Legenda */}
        <div className="flex items-center justify-end gap-1 mt-2 text-[8px] text-muted-foreground">
          <span>Menos</span>
          <div className="w-[10px] h-[10px] rounded-sm bg-surface-2" />
          <div className="w-[10px] h-[10px] rounded-sm lg:h-[14px] lg:w-[14px]" style={{ backgroundColor: 'oklch(0.4 0.1 152)' }} />
          <div className="w-[10px] h-[10px] rounded-sm lg:h-[14px] lg:w-[14px]" style={{ backgroundColor: 'oklch(0.55 0.14 152)' }} />
          <div className="w-[10px] h-[10px] rounded-sm bg-p1" />
          <span>Mais</span>
        </div>
      </div>
    </div>
  );
}

// ============ Gráfico de atividade diária (barras empilhadas) ============
function DailyChart({ data }: { data: { date: string; label: string; total: number; wins: number; losses: number; draws: number }[] }) {
  const W = 300;
  const H = 100;
  const pad = 14;
  const barWidth = (W - pad * 2) / data.length * 0.6;
  const gap = (W - pad * 2) / data.length;
  const maxTotal = Math.max(1, ...data.map((d) => d.total));
  const chartH = H - pad * 2;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-32" role="img" aria-label="Gráfico de atividade dos últimos 7 dias">
      {/* Linhas de grade */}
      {[0.5, 1].map((f) => (
        <line
          key={f}
          x1={pad}
          y1={pad + (1 - f) * chartH}
          x2={W - pad}
          y2={pad + (1 - f) * chartH}
          stroke="var(--border)"
          strokeWidth="0.5"
          strokeDasharray="2 2"
        />
      ))}
      {data.map((d, i) => {
        const x = pad + i * gap + (gap - barWidth) / 2;
        const totalH = (d.total / maxTotal) * chartH;
        const winsH = d.total > 0 ? (d.wins / d.total) * totalH : 0;
        const drawsH = d.total > 0 ? (d.draws / d.total) * totalH : 0;
        const lossesH = d.total > 0 ? (d.losses / d.total) * totalH : 0;
        const baseY = pad + chartH;
        const isToday = i === data.length - 1;
        return (
          <g key={d.date}>
            {/* Vitórias (verde, base) */}
            {winsH > 0 && (
              <motion.rect
                x={x}
                y={baseY - winsH}
                width={barWidth}
                height={winsH}
                fill="var(--p1)"
                rx={2}
                initial={{ height: 0, y: baseY }}
                animate={{ height: winsH, y: baseY - winsH }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
              />
            )}
            {/* Empates (cinza, meio) */}
            {drawsH > 0 && (
              <motion.rect
                x={x}
                y={baseY - winsH - drawsH}
                width={barWidth}
                height={drawsH}
                fill="var(--muted-foreground)"
                rx={2}
                initial={{ height: 0, y: baseY - winsH }}
                animate={{ height: drawsH, y: baseY - winsH - drawsH }}
                transition={{ duration: 0.5, delay: i * 0.05 + 0.1 }}
              />
            )}
            {/* Derrotas (vermelho, topo) */}
            {lossesH > 0 && (
              <motion.rect
                x={x}
                y={baseY - winsH - drawsH - lossesH}
                width={barWidth}
                height={lossesH}
                fill="var(--p2)"
                rx={2}
                initial={{ height: 0, y: baseY - winsH - drawsH }}
                animate={{ height: lossesH, y: baseY - winsH - drawsH - lossesH }}
                transition={{ duration: 0.5, delay: i * 0.05 + 0.2 }}
              />
            )}
            {/* Label do dia */}
            <text
              x={x + barWidth / 2}
              y={H - 2}
              textAnchor="middle"
              fontSize="9"
              className={isToday ? 'fill-gold font-semibold' : 'fill-muted-foreground'}
            >
              {d.label}
            </text>
            {/* Contagem (se > 0) */}
            {d.total > 0 && (
              <text
                x={x + barWidth / 2}
                y={baseY - totalH - 4}
                textAnchor="middle"
                fontSize="9"
                className="fill-foreground font-semibold"
              >
                {d.total}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ============ Cálculos ============
interface ComputedStats {
  winRate: number;
  xpCurve: number[];
  totalDuration: number;
  avgMoves: number;
  fastestMatch: number | null;
  fewestMovesWin: number | null;
  byDifficulty: { difficulty: string; total: number; wins: number; losses: number; draws: number }[];
  last7Days: { date: string; label: string; total: number; wins: number; losses: number; draws: number }[];
  activeDays: number;
  currentStreakDays: number;
}

function computeStats(matches: MatchRecord[]): ComputedStats {
  const humanMatches = matches.filter((m) => m.playerSide);
  const wins = humanMatches.filter((m) => m.result === m.playerSide).length;
  const winRate = humanMatches.length > 0 ? Math.round((wins / humanMatches.length) * 100) : 0;

  // Curva de XP: somar XP ganho por partida (cronológico inverso → chronological)
  const chronological = [...humanMatches].reverse();
  const xpCurve: number[] = [0];
  let cumXp = 0;
  for (const m of chronological) {
    cumXp += xpForMatch(m);
    xpCurve.push(cumXp);
  }

  const totalDuration = matches.reduce((s, m) => s + m.durationSec, 0);
  const avgMoves = matches.length > 0 ? matches.reduce((s, m) => s + m.moveCount, 0) / matches.length : 0;
  const fastestMatch = matches.length > 0 ? Math.min(...matches.map((m) => m.durationSec)) : null;
  const fewestMovesWin = humanMatches.length > 0
    ? Math.min(...humanMatches.filter((m) => m.result === m.playerSide).map((m) => m.moveCount))
    : null;

  // Por dificuldade
  const diffMap = new Map<string, { total: number; wins: number; losses: number; draws: number }>();
  for (const m of matches) {
    if (m.mode !== 'pve' || !m.difficulty) continue;
    const key = m.difficulty === 'easy' ? 'Fácil' : m.difficulty === 'medium' ? 'Médio' : m.difficulty === 'hard' ? 'Difícil' : 'Perfeito';
    const entry = diffMap.get(key) ?? { total: 0, wins: 0, losses: 0, draws: 0 };
    entry.total++;
    if (m.result === m.playerSide) entry.wins++;
    else if (m.result === 'DRAW') entry.draws++;
    else entry.losses++;
    diffMap.set(key, entry);
  }
  const byDifficulty = [
    { difficulty: 'Fácil', ...(diffMap.get('Fácil') ?? { total: 0, wins: 0, losses: 0, draws: 0 }) },
    { difficulty: 'Médio', ...(diffMap.get('Médio') ?? { total: 0, wins: 0, losses: 0, draws: 0 }) },
    { difficulty: 'Difícil', ...(diffMap.get('Difícil') ?? { total: 0, wins: 0, losses: 0, draws: 0 }) },
    { difficulty: 'Perfeito', ...(diffMap.get('Perfeito') ?? { total: 0, wins: 0, losses: 0, draws: 0 }) },
  ];

  // Partidas por dia (últimos 7 dias)
  const dayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const last7Days: ComputedStats['last7Days'] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const dateStr = d.toISOString().slice(0, 10);
    const dayMatches = matches.filter((m) => m.date.slice(0, 10) === dateStr);
    const human = dayMatches.filter((m) => m.playerSide);
    const dayWins = human.filter((m) => m.result === m.playerSide).length;
    const dayDraws = human.filter((m) => m.result === 'DRAW').length;
    const dayLosses = human.length - dayWins - dayDraws;
    last7Days.push({
      date: dateStr,
      label: dayLabels[d.getDay()],
      total: human.length,
      wins: dayWins,
      losses: dayLosses,
      draws: dayDraws,
    });
  }

  // Dias ativos (com pelo menos 1 partida) e streak atual de dias consecutivos
  const activeDays = new Set(humanMatches.map((m) => m.date.slice(0, 10))).size;
  let currentStreakDays = 0;
  const streakCursor = new Date(today);
  streakCursor.setHours(0, 0, 0, 0);
  while (true) {
    const dateStr = streakCursor.toISOString().slice(0, 10);
    const hasMatch = humanMatches.some((m) => m.date.slice(0, 10) === dateStr);
    if (hasMatch) {
      currentStreakDays++;
      streakCursor.setDate(streakCursor.getDate() - 1);
    } else {
      break;
    }
  }

  return {
    winRate,
    xpCurve,
    totalDuration,
    avgMoves,
    fastestMatch,
    fewestMovesWin: fewestMovesWin === Infinity ? null : fewestMovesWin,
    byDifficulty,
    last7Days,
    activeDays,
    currentStreakDays,
  };
}

function xpForMatch(m: MatchRecord): number {
  if (m.result === 'DRAW') return 10;
  if (m.result === m.playerSide) return 30; // vitória
  return 5; // derrota
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}
