/**
 * Home — port 1:1 do `HomeScreen` web: cabeçalho com sino/saldo, cartão do
 * utilizador, banner do torneio, CTAs online/offline, desafio diário,
 * atalhos, modos secundários, salas em destaque, estatísticas e tutorial.
 * Reestilização neon (home.png): painéis chanfrados NeonFrame, verde
 * #2DFF7E a brilhar + dourado para CTAs/prémios, display Bebas Neue.
 */
import { router } from 'expo-router';
import {
  Bell,
  Bot,
  Building2,
  Check,
  ChevronRight,
  Eye,
  Flag,
  Gamepad2,
  Mountain,
  Play,
  Share2,
  ShoppingBag,
  Target,
  Trophy,
  UserPlus,
  Users,
  Waves,
  X,
  Zap,
} from 'lucide-react-native';
import type { ComponentProps, ComponentType } from 'react';
import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BREAKPOINTS, useResponsive } from '@/hooks/use-responsive';
import { AdSlot } from '@/components/game/AdSlot';
import { NeonFrame } from '@/components/game/NeonFrame';
import {
  BalancePill,
  GameButton,
  LevelAvatar,
  SectionTitle,
  XpBar,
} from '@/components/game/ui';
import { getTodayPuzzle } from '@/content';
import { useT } from '@/lib/i18n/hook';
import { playSound } from '@/lib/sound';
import { useChallenge } from '@/store/challenge';
import { useNotifications } from '@/store/notifications';
import { useProfile } from '@/store/profile';
import { colors, radii, spacing, typography } from '@/theme';
import { TiraScreen } from '@/components/tira';

type IconType = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface FeaturedRoom {
  name: string;
  players: string;
  stake: number;
  icon: IconType;
}

const FEATURED_ROOMS: FeaturedRoom[] = [
  { name: 'Luanda', players: '32/50', stake: 100, icon: Building2 },
  { name: 'Benguela', players: '18/40', stake: 50, icon: Waves },
  { name: 'Huambo', players: '12/30', stake: 25, icon: Mountain },
];

const NEON_GREEN = '#2DFF7E';
const NEON_DIM = 'rgba(45, 255, 120, 0.35)';
/** Painéis secundários repetidos — borda quieta + fill flat (só os heroes florescem). */
const NEON_QUIET = 'rgba(45, 255, 120, 0.20)';
const FILL_QUIET = 'rgba(5, 12, 8, 0.75)';

type ResponsiveTextProps = ComponentProps<typeof Text>;

function ResponsiveText({ style, numberOfLines = 1, ...props }: ResponsiveTextProps) {
  const { width } = useResponsive();
  const scale = Math.min(1, width / BREAKPOINTS.compact);
  const flat = StyleSheet.flatten(style);
  const responsiveStyle =
    flat && typeof flat.fontSize === 'number'
      ? [flat, { fontSize: Math.max(10, Math.round(flat.fontSize * scale)) }]
      : style;
  return (
    <Text
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit
      minimumFontScale={0.85}
      {...props}
      style={responsiveStyle}
    />
  );
}

function HomeBrandLogo({ compact }: { compact: boolean }) {
  return (
    <Image
      source={require('@/assets/images/logoh.png')}
      resizeMode="contain"
      accessibilityLabel="Tira o Coco do Meio"
      style={{
        width: compact ? 116 : 156,
        height: compact ? 42 : 52,
        flexShrink: 1,
        maxWidth: '100%',
      }}
    />
  );
}

export default function HomeScreen() {
  const { t } = useT();
  const profile = useProfile();
  const unread = useNotifications((s) => s.unread);
  const { isTiny, isCompact } = useResponsive();
  const [showTournamentBanner, setShowTournamentBanner] = useState(true);

  return (
    <TiraScreen
      style={{ gap: spacing[6] }}
      backgroundImage={require('@/assets/images/Background.png')}
    >
      {isTiny ? (
        <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 2 }}>
          <HomeBrandLogo compact={false} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[2], paddingTop: 2 }}>
          <HomeBrandLogo compact={isCompact} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexShrink: 1, minWidth: 0 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('nav.notifications')}
              onPress={() => router.push('/notifications')}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: radii.pill,
                backgroundColor: pressed ? 'rgba(45, 255, 120, 0.14)' : 'rgba(5, 12, 8, 0.88)',
                borderWidth: 2,
                borderColor: NEON_GREEN,
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              <Bell size={20} color={colors.text} />
              {unread > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    minWidth: 18,
                    height: 18,
                    paddingHorizontal: 4,
                    borderRadius: radii.pill,
                    backgroundColor: colors.p2,
                    borderWidth: 2,
                    borderColor: colors.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ResponsiveText
                    style={{
                      color: colors.white,
                      fontSize: 10,
                      fontWeight: typography.fontWeight.bold,
                      lineHeight: 12,
                      fontFamily: typography.fontFamily.body,
                    }}
                  >
                    {unread > 9 ? '9+' : unread}
                  </ResponsiveText>
                </View>
              ) : null}
            </Pressable>
            <BalancePill coins={profile.coins} compact={isCompact} onClick={() => router.push('/wallet')} />
          </View>
        </View>
      )}

      {/* Cartão do utilizador — chanfro neon verde, avatar lg com coroa */}
      <NeonFrame cut={14} glow style={{ width: '100%' }} contentStyle={{ padding: spacing[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[4] }}>
          <LevelAvatar level={profile.level} size="lg" isTop online />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: 4 }}>
              <ResponsiveText
                numberOfLines={1}
                style={{
                  fontSize: 18,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text,
                  fontFamily: typography.fontFamily.body,
                  flexShrink: 1,
                }}
              >
                {t('home.player_name')}
              </ResponsiveText>
              <View
                style={{
                  paddingHorizontal: spacing[2],
                  paddingVertical: 2,
                  borderRadius: radii.md,
                  backgroundColor: alphaP1,
                }}
              >
                <ResponsiveText
                  style={{
                    fontSize: 11,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.p1,
                    fontFamily: typography.fontFamily.body,
                  }}
                >
                  {t('home.online_status')}
                </ResponsiveText>
              </View>
            </View>
            <ResponsiveText
              style={{
                fontSize: 13.5,
                color: colors.textMuted,
                marginBottom: 10,
                fontFamily: typography.fontFamily.body,
              }}
            >
              {t('home.level_elo', { level: profile.level, elo: profile.elo })}
            </ResponsiveText>
            <XpBar xp={profile.xp} level={profile.level} />
          </View>
        </View>
      </NeonFrame>

      {/* Banner do torneio semanal — chanfro dourado + troféu grande + botão Participar */}
      {showTournamentBanner ? (
        <NeonFrame
          cut={16}
          glow
          borderColor={colors.gold}
          glowColor={NEON_GREEN}
          style={{ width: '100%' }}
          contentStyle={{ padding: spacing[4], gap: spacing[3] }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
            <Trophy size={32} color={colors.gold} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <ResponsiveText
                style={{
                  fontSize: 11,
                  letterSpacing: 0.55,
                  textTransform: 'uppercase',
                  color: colors.gold,
                  fontWeight: typography.fontWeight.semibold,
                  fontFamily: typography.fontFamily.body,
                }}
              >
                {t('home.tournament')}
              </ResponsiveText>
              <ResponsiveText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
                style={{
                  fontFamily: typography.fontFamily.display,
                  fontSize: 30,
                  letterSpacing: 0.6,
                  lineHeight: 34,
                  marginTop: 4,
                  color: colors.white,
                }}
              >
                {t('home.prize')}: 50.000 KZ
              </ResponsiveText>
              <ResponsiveText
                style={{
                  fontSize: 13.5,
                  color: colors.textMuted,
                  marginTop: 4,
                  fontFamily: typography.fontFamily.body,
                }}
              >
                {t('home.tournament_meta')}
              </ResponsiveText>
            </View>
            <Trophy size={80} color={colors.gold} />
          </View>
          <View style={{ alignItems: 'center' }}>
            <NeonFrame
              cut={10}
              glow
              fill={colors.gold}
              borderColor={colors.gold}
              contentStyle={{ paddingHorizontal: spacing[5], paddingVertical: spacing[3] }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.join_now')}
                onPress={() => {
                  playSound('click');
                  router.push('/rooms');
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}
              >
                <Play size={18} color={colors.primaryForeground} fill={colors.primaryForeground} />
                <ResponsiveText
                  style={{
                    fontFamily: typography.fontFamily.display,
                    fontSize: 18,
                    letterSpacing: 0.36,
                    color: colors.primaryForeground,
                  }}
                >
                  {t('home.join_now')}
                </ResponsiveText>
              </Pressable>
            </NeonFrame>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.close_banner')}
            onPress={() => setShowTournamentBanner(false)}
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              width: 48,
              height: 48,
              borderRadius: radii.pill,
              backgroundColor: alphaBg60,
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1,
            }}
          >
            <X size={16} color={colors.textMuted} />
          </Pressable>
        </NeonFrame>
      ) : null}

      {/* Google Ads — banner topo */}
      <AdSlot format="banner-top" />

      {/* CTAs principais: JOGAR ONLINE / JOGAR OFFLINE */}
      <View style={{ flexDirection: 'row', gap: spacing[3] }}>
        <NeonFrame
          cut={14}
          glow
          fill={colors.gold}
          borderColor={colors.gold}
          onPress={() => {
            playSound('click');
            router.push('/rooms');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('home.online')}
          style={{ flex: 1, height: 160 }}
          contentStyle={{ flex: 1, padding: spacing[4], justifyContent: 'space-between' }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: radii.xl,
              backgroundColor: alphaBg20,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Gamepad2 size={20} color={colors.primaryForeground} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ minWidth: 0 }}>
              <ResponsiveText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{
                  fontFamily: typography.fontFamily.display,
                  fontSize: 22.5,
                  letterSpacing: 0.45,
                  lineHeight: 24,
                  color: colors.primaryForeground,
                }}
              >
                {t('home.online')}
              </ResponsiveText>
              <ResponsiveText
                style={{
                  fontSize: 13.5,
                  marginTop: 4,
                  color: colors.primaryForeground,
                  opacity: 0.85,
                  fontFamily: typography.fontFamily.body,
                }}
              >
                {t('home.online.desc')}
              </ResponsiveText>
            </View>
            <ChevronRight size={20} color={colors.white} />
          </View>
        </NeonFrame>

        <NeonFrame
          cut={14}
          glow
          onPress={() => {
            playSound('click');
            router.push('/offline');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('home.offline')}
          style={{ flex: 1, height: 160 }}
          contentStyle={{ flex: 1, padding: spacing[4], justifyContent: 'space-between' }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: radii.xl,
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bot size={20} color={colors.gold} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ minWidth: 0 }}>
              <ResponsiveText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{
                  fontFamily: typography.fontFamily.display,
                  fontSize: 22.5,
                  letterSpacing: 0.45,
                  lineHeight: 24,
                  color: colors.white,
                }}
              >
                {t('home.offline')}
              </ResponsiveText>
              <ResponsiveText
                style={{
                  fontSize: 13.5,
                  marginTop: 4,
                  color: colors.white,
                  fontFamily: typography.fontFamily.body,
                }}
              >
                {t('home.offline.desc')}
              </ResponsiveText>
            </View>
            <ChevronRight size={20} color={colors.text} />
          </View>
        </NeonFrame>
      </View>

      {/* Desafio Diário */}
      <DailyChallengeCard />

      {/* Bloco secundário — gap interno 16 (< gap 24 do ecrã) para os
          painéis repetidos lerem como uma só secção, mais calma. */}
      <View style={{ gap: spacing[4] }}>
        {/* Atalhos rápidos */}
        <View style={{ flexDirection: 'row', gap: spacing[2] }}>
          <Shortcut icon={Users} label={t('nav.rooms')} onClick={() => router.push('/rooms')} />
          <Shortcut icon={UserPlus} label={t('profile.friends')} onClick={() => router.push('/friends')} />
          <Shortcut icon={ShoppingBag} label={t('nav.shop')} onClick={() => router.push('/shop')} />
          <Shortcut icon={Zap} label={t('home.bets')} onClick={() => router.push('/wallet')} />
          <Shortcut icon={Share2} label={t('nav.share')} onClick={() => router.push('/share')} />
        </View>

        {/* Modos secundários */}
        <View style={{ flexDirection: 'row', gap: spacing[3] }}>
          <FeatureCard
            icon={Flag}
            eyebrow={t('home.mode_story')}
            title={t('home.campaign')}
            description={t('home.campaign_levels')}
            onClick={() => router.push('/campaign')}
          />
          <FeatureCard
            icon={Eye}
            eyebrow={t('home.mode_spectator')}
            title={t('home.watch')}
            description={t('home.watch_short')}
            onClick={() => router.push('/watch')}
          />
        </View>

        {/* Jogos em destaque */}
        <View>
          <SectionTitle
            title={t('home.featured')}
            action={
              <Pressable accessibilityRole="button" onPress={() => router.push('/rooms')}>
                <ResponsiveText
                  style={{
                    fontSize: 13.5,
                    color: colors.gold,
                    fontFamily: typography.fontFamily.body,
                  }}
                >
                  {t('home.see_all')}
                </ResponsiveText>
              </Pressable>
            }
          />
          <View style={{ gap: 10 }}>
            {FEATURED_ROOMS.map((room) => {
              const Icon = room.icon;
              return (
                <NeonFrame
                  key={room.name}
                  cut={12}
                  borderColor={NEON_QUIET}
                  strokeWidth={1}
                  fill={FILL_QUIET}
                  style={{ width: '100%' }}
                  contentStyle={{
                    padding: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: radii.xl,
                      backgroundColor: colors.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={20} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                      <ResponsiveText
                        numberOfLines={1}
                        style={{
                          fontSize: 15.75,
                          fontWeight: typography.fontWeight.semibold,
                          color: colors.text,
                          fontFamily: typography.fontFamily.body,
                          flexShrink: 1,
                        }}
                      >
                        {t('home.room_name', { name: room.name })}
                      </ResponsiveText>
                      <ResponsiveText
                        style={{
                          fontSize: 11,
                          color: colors.textMuted,
                          fontFamily: typography.fontFamily.body,
                        }}
                      >
                        {room.players}
                      </ResponsiveText>
                    </View>
                    <ResponsiveText
                      style={{
                        fontSize: 13.5,
                        color: colors.gold,
                        fontWeight: typography.fontWeight.medium,
                        marginTop: 2,
                        fontFamily: typography.fontFamily.body,
                      }}
                    >
                      {t('home.stake', { n: room.stake })}
                    </ResponsiveText>
                  </View>
                  <GameButton
                    variant="outline"
                    style={{ height: 48, paddingHorizontal: 14 }}
                    textStyle={{ fontSize: 13.5 }}
                    onPress={() => router.push('/rooms')}
                  >
                    {t('home.enter')}
                  </GameButton>
                </NeonFrame>
              );
            })}
          </View>
        </View>

        {/* Estatísticas rápidas */}
        <NeonFrame
          cut={12}
          borderColor={NEON_QUIET}
          strokeWidth={1}
          fill={FILL_QUIET}
          style={{ width: '100%' }}
          contentStyle={{ padding: spacing[4] }}
        >
          <SectionTitle title={t('home.stats')} />
          <View style={{ flexDirection: 'row' }}>
            <Stat label={t('home.wins')} value={profile.wins} color={colors.p1} />
            <Stat label={t('home.losses')} value={profile.losses} color={colors.p2} />
            <Stat label={t('home.draws')} value={profile.draws} color={colors.textMuted} />
          </View>
        </NeonFrame>

        {/* Botão de tutorial para novos */}
        {profile.totalMatches < 3 ? (
          <GameButton
            variant="outline"
            style={{ width: '100%' }}
            onPress={() => router.push('/tutorial')}
          >
            <Gamepad2 size={16} color={colors.text} style={{ marginRight: spacing[2] }} />
            <ResponsiveText
              style={{
                fontSize: 15.75,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text,
                fontFamily: typography.fontFamily.body,
              }}
            >
              {t('home.tutorial')}
            </ResponsiveText>
          </GameButton>
        ) : null}
      </View>
    </TiraScreen>
  );
}

const alphaP1 = 'rgba(16, 178, 90, 0.15)';
const alphaBg60 = 'rgba(5, 10, 8, 0.60)';
const alphaBg20 = 'rgba(5, 10, 8, 0.20)';

function Shortcut({
  icon: Icon,
  label,
  onClick,
}: {
  icon: IconType;
  label: string;
  onClick: () => void;
}) {
  return (
    <NeonFrame
      cut={10}
      borderColor={NEON_DIM}
      strokeWidth={1}
      fill={FILL_QUIET}
      onPress={onClick}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ flex: 1 }}
      contentStyle={{
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing[2],
        padding: spacing[3],
        minHeight: 76,
      }}
    >
      <View style={{ opacity: 0.6 }}>
        <Icon size={20} color={colors.gold} />
      </View>
      <ResponsiveText
        style={{
          fontSize: 13.5,
          color: colors.textMuted,
          fontWeight: typography.fontWeight.medium,
          fontFamily: typography.fontFamily.body,
          textAlign: 'center',
        }}
      >
        {label}
      </ResponsiveText>
    </NeonFrame>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <ResponsiveText
        style={{
          fontFamily: typography.fontFamily.display,
          fontSize: 33.75,
          letterSpacing: 0.675,
          lineHeight: 33.75,
          color,
        }}
      >
        {value}
      </ResponsiveText>
      <ResponsiveText
        style={{
          fontSize: 13.5,
          color: colors.textMuted,
          marginTop: 4,
          fontFamily: typography.fontFamily.body,
        }}
      >
        {label}
      </ResponsiveText>
    </View>
  );
}

function FeatureCard({
  icon: Icon,
  eyebrow,
  title,
  description,
  onClick,
}: {
  icon: IconType;
  eyebrow: string;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <NeonFrame
      cut={12}
      borderColor={NEON_QUIET}
      strokeWidth={1}
      fill={FILL_QUIET}
      onPress={onClick}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={{ flex: 1, minWidth: 0 }}
      contentStyle={{
        alignItems: 'flex-start',
        gap: spacing[3],
        padding: spacing[4],
        minWidth: 0,
        width: '100%',
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: radii.xl,
          backgroundColor: colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={20} color={colors.gold} />
      </View>
      <View style={{ flexShrink: 1, minWidth: 0, width: '100%' }}>
        <ResponsiveText
          style={{
            fontSize: 11,
            letterSpacing: 0.55,
            textTransform: 'uppercase',
            color: colors.textMuted,
            fontWeight: typography.fontWeight.semibold,
            fontFamily: typography.fontFamily.body,
          }}
        >
          {eyebrow}
        </ResponsiveText>
        <ResponsiveText
          numberOfLines={2}
          style={{
            fontFamily: typography.fontFamily.display,
            fontSize: 20.25,
            letterSpacing: 0.405,
            lineHeight: 25.31,
            marginTop: 2,
            color: colors.text,
          }}
        >
          {title}
        </ResponsiveText>
        <ResponsiveText
          numberOfLines={2}
          style={{
            fontSize: 13.5,
            color: colors.textMuted,
            marginTop: 4,
            fontFamily: typography.fontFamily.body,
          }}
        >
          {description}
        </ResponsiveText>
      </View>
    </NeonFrame>
  );
}

function DailyChallengeCard() {
  const { t } = useT();
  const isSolved = useChallenge((s) => s.isSolved);
  const puzzle = getTodayPuzzle();
  const solved = isSolved(puzzle.id);

  return (
    <NeonFrame
      cut={14}
      glow
      onPress={() => router.push('/challenge')}
      accessibilityRole="button"
      accessibilityLabel={t('home.daily_challenge')}
      style={{ width: '100%' }}
      contentStyle={{ padding: spacing[4] }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: radii.pill,
            backgroundColor: colors.bg,
            borderWidth: 2,
            borderColor: NEON_GREEN,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Target size={24} color={colors.gold} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: 4 }}>
            <ResponsiveText
              style={{
                fontSize: 11,
                letterSpacing: 0.55,
                textTransform: 'uppercase',
                color: NEON_GREEN,
                fontWeight: typography.fontWeight.semibold,
                fontFamily: typography.fontFamily.body,
              }}
            >
              {t('home.daily_challenge')}
            </ResponsiveText>
            {solved ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: spacing[2],
                  paddingVertical: 2,
                  borderRadius: radii.md,
                  backgroundColor: 'rgba(16, 178, 90, 0.20)',
                }}
              >
                <Check size={12} color={colors.p1} />
                <ResponsiveText
                  style={{
                    fontSize: 11,
                    fontWeight: typography.fontWeight.semibold,
                    color: colors.p1,
                    fontFamily: typography.fontFamily.body,
                  }}
                >
                  {t('home.solved')}
                </ResponsiveText>
              </View>
            ) : null}
          </View>
          <ResponsiveText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{
              fontFamily: typography.fontFamily.display,
              fontSize: 22.5,
              letterSpacing: 0.45,
              lineHeight: 28.13,
              color: colors.white,
            }}
          >
            {puzzle.title}
          </ResponsiveText>
          <ResponsiveText
            style={{
              fontSize: 13.5,
              color: colors.textMuted,
              marginTop: 2,
              fontFamily: typography.fontFamily.body,
            }}
          >
            {t('home.daily_challenge.meta', { difficulty: puzzle.difficulty, reward: 200 })} •{' '}
            {solved ? t('home.already_solved') : t('home.unsolved')}
          </ResponsiveText>
        </View>
        <Image
          source={require('@/assets/images/table/Egyptian.png')}
          resizeMode="contain"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ width: 110, height: 90 }}
        />
        <ChevronRight size={20} color={colors.text} />
      </View>
    </NeonFrame>
  );
}
