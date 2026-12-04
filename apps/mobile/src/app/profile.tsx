/**
 * Profile — port 1:1 do ProfileScreen web: identidade (avatar/nível/Elo/XP),
 * estatísticas, sequências, progressão de dificuldades, histórico de partidas,
 * conquistas e amigos. Reset de progresso com confirmação — tudo local.
 */
import { useState, type ReactNode } from 'react';
import { router } from 'expo-router';
import {
  Award,
  BarChart3,
  Brain,
  Calendar,
  ChevronRight,
  Clock,
  Crown,
  Gem,
  History,
  Lock,
  LogOut,
  Play,
  Share2,
  Smile,
  TrendingUp,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { Alert, Pressable, ScrollView, Text, View, type TextStyle } from 'react-native';
import type { Difficulty } from '@tira/ai';
import { AchievementIcon } from '@/components/game/achievement-icon';
import {
  FilterChip,
  GameButton,
  GameCard,
  LevelAvatar,
  ResultBadge,
  SectionTitle,
  XpBar,
} from '@/components/game/ui';
import { TiraScreen, alpha } from '@/components/tira';
import { useT } from '@/lib/i18n/hook';
import type { I18nKey } from '@/lib/i18n';
import { useAuth } from '@/store/auth';
import { useProfile, type MatchRecord } from '@/store/profile';
import { getUnlockRequirement, useProgression } from '@/store/progression';
import { colors, radii, spacing, typography } from '@/theme';

type Tab = 'history' | 'achievements' | 'friends';

const BODY = typography.fontFamily.body;
const DISPLAY = typography.fontFamily.display;

const HEADER_NAME: TextStyle = {
  fontFamily: DISPLAY,
  fontSize: 27,
  letterSpacing: 0.675,
  color: colors.text,
};
const HEADER_ACCOUNT: TextStyle = {
  fontSize: 13.5,
  color: colors.textMuted,
  fontFamily: BODY,
};
const TINY_UPPER: TextStyle = {
  fontSize: 10,
  letterSpacing: 0.5,
  textTransform: 'uppercase',
  color: colors.textMuted,
  fontFamily: BODY,
};
const BUTTON_LABEL: TextStyle = {
  fontSize: 15.75,
  fontWeight: typography.fontWeight.semibold,
  fontFamily: BODY,
};

const DIFF_META: { id: Difficulty; labelKey: I18nKey; color: string; Icon: LucideIcon }[] = [
  { id: 'easy', labelKey: 'diff.easy', color: colors.p1, Icon: Smile },
  { id: 'medium', labelKey: 'diff.medium', color: colors.gold, Icon: Brain },
  { id: 'hard', labelKey: 'diff.hard', color: colors.orange, Icon: Gem },
  { id: 'perfect', labelKey: 'diff.perfect', color: colors.p2, Icon: Crown },
];

const DIFF_KEY: Record<Difficulty, I18nKey> = {
  easy: 'diff.easy',
  medium: 'diff.medium',
  hard: 'diff.hard',
  perfect: 'diff.perfect',
};

export default function ProfileScreen() {
  const { t, lang } = useT();
  const profile = useProfile();
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const signingOut = useAuth((s) => s.pending);
  const [tab, setTab] = useState<Tab>('history');

  const winRate =
    profile.totalMatches > 0
      ? Math.round((profile.wins / profile.totalMatches) * 100)
      : 0;

  const unlockedAchievements = profile.achievements.filter((a) => a.unlockedAt);

  // Nome/identificador a mostrar: Google (nome) > email > telefone > genérico.
  const meta = (user?.user_metadata ?? {}) as { full_name?: string; name?: string };
  const displayName =
    meta.full_name?.trim() ||
    meta.name?.trim() ||
    user?.email?.split('@')[0] ||
    user?.phone ||
    t('home.player_name');
  const accountLine =
    user?.email ||
    user?.phone ||
    t('home.level_elo', { level: profile.level, elo: profile.elo });

  const handleReplay = (matchId: string) => {
    router.push({ pathname: '/replay', params: { matchId } });
  };

  const handleShare = (matchId: string) => {
    router.push({ pathname: '/share', params: { matchId } });
  };

  const confirmReset = () => {
    Alert.alert(t('profile.reset'), t('profile.reset_confirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.reset'),
        style: 'destructive',
        onPress: () => useProfile.getState().resetProfile(),
      },
    ]);
  };

  return (
    <TiraScreen>
      {/* Cabeçalho do perfil */}
      <GameCard glow="gold" style={{ padding: spacing[5] }}>
        <View style={{ alignItems: 'center', gap: spacing[3] }}>
          <LevelAvatar
            name={displayName}
            level={profile.level}
            size="lg"
            isTop={profile.elo > 1500}
            online
          />
          <View style={{ alignItems: 'center' }}>
            <Text numberOfLines={1} style={HEADER_NAME}>
              {displayName}
            </Text>
            <Text numberOfLines={1} style={HEADER_ACCOUNT}>
              {accountLine}
            </Text>
          </View>
          <View style={{ width: '100%', maxWidth: 320 }}>
            <XpBar xp={profile.xp} level={profile.level} />
          </View>
        </View>
      </GameCard>

      {/* Estatísticas */}
      <View style={{ flexDirection: 'row', gap: spacing[2] }}>
        <StatCard
          icon={<Trophy size={16} color={colors.p1} />}
          value={profile.wins}
          label={t('home.wins')}
          color={colors.p1}
        />
        <StatCard
          icon={<TrendingUp size={16} color={colors.p2} />}
          value={profile.losses}
          label={t('home.losses')}
          color={colors.p2}
        />
        <StatCard
          icon={<Award size={16} color={colors.textMuted} />}
          value={profile.draws}
          label={t('home.draws')}
          color={colors.textMuted}
        />
        <StatCard
          icon={<Crown size={16} color={colors.gold} />}
          value={`${winRate}%`}
          label={t('profile.win_rate')}
          color={colors.gold}
        />
      </View>

      {/* Sequência */}
      <GameCard style={{ padding: spacing[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <StreakCol label={t('profile.current_streak')} value={profile.currentStreak} color={colors.p1} />
          <Divider />
          <StreakCol label={t('profile.best_streak')} value={profile.bestStreak} color={colors.gold} />
          <Divider />
          <StreakCol label={t('profile.matches')} value={profile.totalMatches} color={colors.text} />
        </View>
      </GameCard>

      {/* Progressão de dificuldades */}
      <ProgressionPanel />

      {/* Botão de estatísticas detalhadas */}
      <GameButton variant="gold" style={{ width: '100%' }} onPress={() => router.push('/stats')}>
        <BarChart3 size={16} color={colors.primaryForeground} />
        <Text style={[BUTTON_LABEL, { color: colors.primaryForeground }]}>
          {t('profile.detailed_stats')}
        </Text>
      </GameButton>

      {/* Prémios (tab removida da TabBar — acedida a partir do perfil) */}
      <GameButton variant="outline" style={{ width: '100%' }} onPress={() => router.push('/achievements')}>
        <Award size={16} color={colors.text} />
        <Text style={BUTTON_LABEL}>{t('profile.prizes')}</Text>
        <ChevronRight size={16} color={colors.text} />
      </GameButton>

      {/* Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing[2], paddingBottom: spacing[1] }}
      >
        <FilterChip active={tab === 'history'} onClick={() => setTab('history')}>
          {t('profile.history')}
        </FilterChip>
        <FilterChip active={tab === 'achievements'} onClick={() => setTab('achievements')}>
          {t('profile.achievements_count', { n: unlockedAchievements.length })}
        </FilterChip>
        <FilterChip active={tab === 'friends'} onClick={() => setTab('friends')}>
          {t('profile.friends')}
        </FilterChip>
      </ScrollView>

      {/* Conteúdo da tab */}
      {tab === 'history' ? (
        <View style={{ gap: spacing[2] }}>
          {profile.matches.length === 0 ? (
            <GameCard style={{ padding: spacing[8], alignItems: 'center' }}>
              <View style={{ marginBottom: spacing[3] }}>
                <History size={40} color={colors.textMuted} />
              </View>
              <Text
                style={{
                  fontSize: 15.75,
                  color: colors.textMuted,
                  fontFamily: BODY,
                  textAlign: 'center',
                  marginBottom: spacing[4],
                }}
              >
                {t('profile.no_matches')}
              </Text>
              <GameButton variant="p1" onPress={() => router.push('/offline')}>
                {t('profile.play_now')}
              </GameButton>
            </GameCard>
          ) : (
            <>
              {profile.matches.slice(0, 20).map((m) => (
                <MatchRow
                  key={m.id}
                  match={m}
                  onShare={() => handleShare(m.id)}
                  onReplay={() => handleReplay(m.id)}
                />
              ))}
              {profile.matches.length > 20 ? (
                <Text
                  style={{
                    textAlign: 'center',
                    fontSize: 11,
                    color: colors.textMuted,
                    fontFamily: BODY,
                    paddingVertical: spacing[2],
                  }}
                >
                  {t('profile.recent_note', { n: profile.matches.length })}
                </Text>
              ) : null}
            </>
          )}
        </View>
      ) : null}

      {tab === 'achievements' ? (
        <View style={{ gap: spacing[2] }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] }}>
            {profile.achievements.map((a) => (
              <GameCard
                key={a.id}
                glow={a.unlockedAt ? 'gold' : null}
                style={{
                  width: '48%',
                  padding: spacing[3],
                  opacity: a.unlockedAt ? 1 : 0.5,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2] }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: radii.lg,
                      backgroundColor: a.unlockedAt ? alpha(colors.gold, 0.15) : colors.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AchievementIcon
                      icon={a.icon}
                      size={20}
                      color={a.unlockedAt ? colors.gold : colors.textMuted}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={{
                        fontSize: 13.5,
                        fontWeight: typography.fontWeight.semibold,
                        lineHeight: 14,
                        color: colors.text,
                        fontFamily: BODY,
                      }}
                    >
                      {t(`achievement.${a.id}.title` as I18nKey)}
                    </Text>
                    <Text
                      style={{
                        marginTop: 2,
                        fontSize: 10,
                        lineHeight: 12,
                        color: colors.textMuted,
                        fontFamily: BODY,
                      }}
                    >
                      {t(`achievement.${a.id}.desc` as I18nKey)}
                    </Text>
                    {a.unlockedAt ? (
                      <Text
                        style={{
                          marginTop: spacing[1],
                          fontSize: 9,
                          color: colors.gold,
                          fontFamily: BODY,
                        }}
                      >
                        {formatDate(a.unlockedAt, lang, t)}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </GameCard>
            ))}
          </View>
          <GameButton
            variant="outline"
            style={{ width: '100%' }}
            onPress={() => router.push('/achievements')}
          >
            <Text style={BUTTON_LABEL}>{t('profile.see_all_achievements')}</Text>
            <ChevronRight size={16} color={colors.text} />
          </GameButton>
        </View>
      ) : null}

      {tab === 'friends' ? (
        <GameCard style={{ padding: spacing[8], alignItems: 'center' }}>
          <View style={{ marginBottom: spacing[3] }}>
            <Users size={40} color={colors.textMuted} />
          </View>
          <Text
            style={{
              fontSize: 15.75,
              color: colors.textMuted,
              fontFamily: BODY,
              textAlign: 'center',
              marginBottom: spacing[1],
            }}
          >
            {t('profile.friends.title')}
          </Text>
          <Text
            style={{
              fontSize: 11,
              color: colors.textMuted,
              fontFamily: BODY,
              textAlign: 'center',
              marginBottom: spacing[4],
            }}
          >
            {t('profile.friends.desc')}
          </Text>
          <GameButton variant="p1" onPress={() => router.push('/offline')}>
            {t('profile.friends.play_ai')}
          </GameButton>
        </GameCard>
      ) : null}

      {/* Sessão / conta */}
      {user ? (
        <GameButton
          variant="outline"
          style={{ width: '100%' }}
          disabled={signingOut}
          onPress={() => void signOut()}
        >
          <LogOut size={16} color={colors.text} />
          <Text style={BUTTON_LABEL}>{signingOut ? t('profile.signing_out') : t('settings.logout')}</Text>
        </GameButton>
      ) : null}

      {/* Botão de reset (discreto) */}
      {profile.totalMatches > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={confirmReset}
          style={({ pressed }) => ({
            width: '100%',
            paddingVertical: spacing[2],
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text
            style={{
              textAlign: 'center',
              fontSize: 10,
              color: colors.textMuted,
              fontFamily: BODY,
            }}
          >
            {t('profile.reset')}
          </Text>
        </Pressable>
      ) : null}
    </TiraScreen>
  );
}

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: ReactNode;
  value: number | string;
  label: string;
  color: string;
}) {
  return (
    <GameCard style={{ flex: 1, padding: spacing[3], alignItems: 'center' }}>
      <View style={{ marginBottom: spacing[1] }}>{icon}</View>
      <Text
        style={{
          fontFamily: DISPLAY,
          fontSize: 22.5,
          letterSpacing: 0.45,
          lineHeight: 22.5,
          color,
        }}
      >
        {value}
      </Text>
      <Text
        style={{
          marginTop: 2,
          fontSize: 9,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          color: colors.textMuted,
          fontFamily: BODY,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </GameCard>
  );
}

function StreakCol({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'flex-start' }}>
      <Text style={TINY_UPPER}>{label}</Text>
      <Text style={{ fontFamily: DISPLAY, fontSize: 27, letterSpacing: 0.54, color }}>{value}</Text>
    </View>
  );
}

function Divider() {
  return (
    <View
      style={{
        width: 1,
        height: 40,
        backgroundColor: alpha(colors.white, 0.04),
      }}
    />
  );
}

function MatchRow({
  match,
  onShare,
  onReplay,
}: {
  match: MatchRecord;
  onShare: () => void;
  onReplay: () => void;
}) {
  const { t, lang } = useT();
  return (
    <GameCard style={{ padding: spacing[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
        <ResultBadge result={match.result} playerSide={match.playerSide} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 15.75,
              fontWeight: typography.fontWeight.medium,
              color: colors.text,
              fontFamily: BODY,
            }}
          >
            {t('profile.vs', { opponent: match.opponent })}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing[3],
              marginTop: 2,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
              <Calendar size={12} color={colors.textMuted} />
              <Text style={{ fontSize: 10, color: colors.textMuted, fontFamily: BODY }}>
                {formatDate(match.date, lang, t)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
              <Clock size={12} color={colors.textMuted} />
              <Text style={{ fontSize: 10, color: colors.textMuted, fontFamily: BODY }}>
                {`${match.durationSec}s`}
              </Text>
            </View>
            <Text style={{ fontSize: 10, color: colors.textMuted, fontFamily: BODY }}>
              {t('profile.moves_count', { n: match.moveCount })}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.share_match')}
            onPress={onShare}
            style={({ pressed }) => ({
              width: 48,
              height: 48,
              borderRadius: radii.lg,
              backgroundColor: pressed ? alpha(colors.gold, 0.2) : colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <Share2 size={14} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.view_replay')}
            onPress={onReplay}
            style={({ pressed }) => ({
              width: 48,
              height: 48,
              borderRadius: radii.lg,
              backgroundColor: pressed ? alpha(colors.gold, 0.2) : colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <Play size={14} color={colors.text} />
          </Pressable>
        </View>
      </View>
    </GameCard>
  );
}

function formatDate(
  iso: string,
  lang: string,
  t: (key: I18nKey, vars?: Record<string, string | number>) => string,
): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return t('time.now');
  if (mins < 60) return t('time.minutes', { n: mins });
  if (hours < 24) return t('time.hours', { n: hours });
  if (days < 7) return t('time.days', { n: days });
  return d.toLocaleDateString(lang, { day: '2-digit', month: 'short' });
}

// ============ Painel de progressão de dificuldades ============
function ProgressionPanel() {
  const { t } = useT();
  const wins = useProgression((s) => s.winsByDifficulty);
  const unlocked = useProgression((s) => s.unlocked);

  return (
    <GameCard style={{ padding: spacing[4] }}>
      <SectionTitle title={t('profile.ai_levels')} />
      <View style={{ gap: 10 }}>
        {DIFF_META.map((d) => {
          const isUnlocked = unlocked[d.id];
          const req = getUnlockRequirement(d.id);
          const currentWins = req ? wins[req.difficulty] : 0;
          const pct = req && req.wins > 0 ? Math.min(100, (currentWins / req.wins) * 100) : 100;

          return (
            <View
              key={d.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing[3],
                opacity: isUnlocked ? 1 : 0.6,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: radii.lg,
                  backgroundColor: isUnlocked ? colors.surfaceAlt : alpha(colors.surfaceAlt, 0.5),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isUnlocked ? (
                  <d.Icon size={20} color={d.color} />
                ) : (
                  <Lock size={16} color={colors.textMuted} />
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: spacing[1],
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontWeight: typography.fontWeight.semibold,
                      color: isUnlocked ? d.color : colors.textMuted,
                      fontFamily: BODY,
                    }}
                  >
                    {t(d.labelKey)}
                  </Text>
                  {isUnlocked ? (
                    <Text style={{ fontSize: 10, color: colors.textMuted, fontFamily: BODY }}>
                      {t('profile.wins_count', { n: wins[d.id] })}
                    </Text>
                  ) : req ? (
                    <Text style={{ fontSize: 10, color: colors.gold, fontFamily: BODY }}>
                      {t('profile.requirement', {
                        wins: currentWins,
                        req: req.wins,
                        diff: t(DIFF_KEY[req.difficulty]),
                      })}
                    </Text>
                  ) : null}
                </View>
                {!isUnlocked && req ? (
                  <View
                    style={{
                      height: 6,
                      borderRadius: radii.pill,
                      backgroundColor: colors.surfaceAlt,
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: radii.pill,
                        backgroundColor: colors.p1,
                      }}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </GameCard>
  );
}
