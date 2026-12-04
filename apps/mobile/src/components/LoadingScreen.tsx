/**
 * LoadingScreen — fundo `splash.png` + só um spinner a rodar ao centro.
 * Montado no `_layout` enquanto a sessão inicializa; não mostra mais
 * informações (logo/títulos já vêm desenhados na própria imagem).
 */
import { ActivityIndicator, ImageBackground, StyleSheet } from 'react-native';
import { colors } from '@/theme';

export function LoadingScreen() {
  return (
    <ImageBackground
      source={require('@/assets/images/splash.png')}
      resizeMode="cover"
      style={styles.root}
      accessibilityRole="progressbar"
      accessibilityLabel="A carregar"
    >
      <ActivityIndicator size="large" color={colors.gold} />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
});
