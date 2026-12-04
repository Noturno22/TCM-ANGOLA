/**
 * Sobre — port fiel do AboutScreen web: hero (logo/título/slogan), cartão de
 * identidade, sobre o jogo, identidade cultural angolana, ações rápidas e
 * créditos.
 */
import { router } from 'expo-router';
import { BookOpen, GraduationCap, Heart, Hash, Info, MapPin, Tag } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { motion } from '@/lib/motion';
import { GameButton, GameCard, GameLogo, SectionTitle } from '@/components/game/ui';
import { TiraScreen, alpha } from '@/components/tira';
import { useT } from '@/lib/i18n/hook';
import { colors, radii, spacing, typography } from '@/theme';

export default function AboutScreen() {
  const { t } = useT();
  return (
    <TiraScreen>
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ alignItems: 'center', paddingTop: spacing[2] }}
      >
        <GameLogo size="md" />
        <Text
          style={{
            marginTop: spacing[3],
            color: colors.text,
            fontFamily: typography.fontFamily.display,
            fontSize: typography.fontSize['3xl'],
            letterSpacing: 1.6875,
            lineHeight: 33.75,
            textAlign: 'center',
          }}
        >
          {t('app.title')}
        </Text>
        <Text
          style={{
            marginTop: spacing[1],
            color: colors.gold,
            fontFamily: typography.fontFamily.display,
            fontSize: typography.fontSize.lg,
            letterSpacing: 0.45,
            textAlign: 'center',
            textShadowColor: alpha(colors.gold, 0.35),
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: 12,
          }}
        >
          {t('about.tagline')}
        </Text>
      </motion.div>

      {/* Cartão de identidade */}
      <GameCard glow="gold" style={{ padding: spacing[5] }}>
        <SectionTitle title={t('about.identity')} />
        <View style={{ gap: spacing[3] }}>
          <InfoRow
            icon={<Tag width={16} height={16} color={colors.textMuted} />}
            label={t('about.name')}
            value={t('app.title')}
          />
          <InfoRow
            icon={<BookOpen width={16} height={16} color={colors.textMuted} />}
            label={t('about.category')}
            value={t('about.category_value')}
          />
          <InfoRow
            icon={<MapPin width={16} height={16} color={colors.textMuted} />}
            label={t('about.origin')}
            value={t('about.origin_value')}
            highlight="gold"
          />
          <InfoRow
            icon={<Hash width={16} height={16} color={colors.textMuted} />}
            label={t('about.version')}
            value="1.0"
          />
        </View>
      </GameCard>

      {/* Sobre o jogo */}
      <GameCard style={{ padding: spacing[5] }}>
        <SectionTitle title={t('about.about_title')} />
        <View style={{ gap: spacing[3] }}>
          <Text style={PARAGRAPH}>{t('about.p1')}</Text>
          <Text style={PARAGRAPH}>{t('about.p2')}</Text>
        </View>
      </GameCard>

      {/* Identidade cultural angolana */}
      <GameCard style={{ padding: spacing[5] }}>
        <SectionTitle title={t('about.cultural_title')} />
        <View style={{ gap: spacing[3] }}>
          <Text style={PARAGRAPH}>{t('about.c1')}</Text>
          <Text style={PARAGRAPH}>{t('about.c2')}</Text>
          <Text style={PARAGRAPH}>{t('about.c3')}</Text>
        </View>
      </GameCard>

      {/* Ações rápidas */}
      <View style={{ flexDirection: 'row', gap: spacing[3] }}>
        <GameButton
          variant="outline"
          style={{ flex: 1 }}
          onPress={() => router.push('/how-to-play')}
          accessibilityLabel={t('settings.how_to_play')}
        >
          <BookOpen width={16} height={16} color={colors.text} />
          <Text style={ACTION_TEXT}>{t('settings.how_to_play')}</Text>
        </GameButton>
        <GameButton
          variant="p1"
          style={{ flex: 1 }}
          onPress={() => router.push('/tutorial')}
          accessibilityLabel={t('nav.tutorial')}
        >
          <GraduationCap width={16} height={16} color={colors.white} />
          <Text style={[ACTION_TEXT, { color: colors.white }]}>{t('nav.tutorial')}</Text>
        </GameButton>
      </View>

      {/* Créditos */}
      <View
        style={{
          alignItems: 'center',
          paddingTop: spacing[4],
          paddingBottom: spacing[2],
          gap: spacing[1] + 2,
        }}
      >
        <View style={CREDITS_ROW}>
          <Heart width={14} height={14} color={colors.p2} />
          <Text style={CREDIT_TEXT}>{t('about.credits')}</Text>
        </View>
        <View style={CREDITS_ROW}>
          <Info width={12} height={12} color={colors.textMuted} />
          <Text style={SMALL_CREDIT_TEXT}>{t('wallet.virtual')}</Text>
        </View>
      </View>
    </TiraScreen>
  );
}

const PARAGRAPH = {
  color: colors.textMuted,
  fontFamily: typography.fontFamily.body,
  fontSize: typography.fontSize.sm,
  lineHeight: 22.75,
} as const;

const ACTION_TEXT = {
  color: colors.text,
  fontFamily: typography.fontFamily.body,
  fontSize: typography.fontSize.sm,
  fontWeight: typography.fontWeight.semibold,
} as const;

const CREDITS_ROW = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: spacing[1] + 2,
} as const;

const CREDIT_TEXT = {
  color: colors.textMuted,
  fontFamily: typography.fontFamily.body,
  fontSize: typography.fontSize.xs,
} as const;

const SMALL_CREDIT_TEXT = {
  color: colors.textMuted,
  fontFamily: typography.fontFamily.body,
  fontSize: 10,
  letterSpacing: 1,
  textTransform: 'uppercase',
} as const;

function InfoRow({
  icon,
  label,
  value,
  highlight,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  highlight?: 'gold' | 'p1' | 'p2';
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: radii.lg,
          backgroundColor: colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </View>
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: spacing[3],
        }}
      >
        <Text
          style={{
            color: colors.textMuted,
            fontFamily: typography.fontFamily.body,
            fontSize: typography.fontSize.xs,
            letterSpacing: 0.6,
            textTransform: 'uppercase',
          }}
        >
          {label}
        </Text>
        <Text
          style={
            highlight === 'gold'
              ? {
                  color: colors.gold,
                  fontFamily: typography.fontFamily.display,
                  fontSize: typography.fontSize.base,
                  letterSpacing: 0.4,
                }
              : {
                  color: colors.text,
                  fontFamily: typography.fontFamily.body,
                  fontSize: typography.fontSize.sm,
                  fontWeight: typography.fontWeight.medium,
                }
          }
        >
          {value}
        </Text>
      </View>
    </View>
  );
}
