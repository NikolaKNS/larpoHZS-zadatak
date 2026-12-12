import { GlassContainer, GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

let liquid: boolean | null = null;

/** True only when Expo Go / the binary can render iOS 26 liquid glass. */
export function liquidGlassEnabled() {
  if (liquid !== null) return liquid;
  if (Platform.OS !== 'ios') {
    liquid = false;
    return false;
  }
  try {
    liquid = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    liquid = false;
  }
  return liquid;
}

type GlassProps = ViewProps & {
  children?: ReactNode;
  effect?: 'regular' | 'clear';
  interactive?: boolean;
  tint?: string;
  /** Solid or frosted fill used when liquid glass is unavailable. */
  fallbackColor?: string;
  separator?: 'top' | 'bottom';
};

export function GlassSurface({
  children,
  style,
  effect = 'regular',
  interactive = false,
  tint,
  fallbackColor,
  separator,
  ...rest
}: GlassProps) {
  if (liquidGlassEnabled()) {
    return (
      <GlassView
        glassEffectStyle={effect}
        isInteractive={interactive}
        tintColor={tint}
        colorScheme="auto"
        style={style}
        {...rest}
      >
        {children}
      </GlassView>
    );
  }
  const veil = fallbackColor ?? 'rgba(255, 255, 255, 0.86)';
  const edge =
    separator === 'bottom'
      ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(23, 25, 40, 0.12)' }
      : separator === 'top'
        ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(23, 25, 40, 0.12)' }
        : null;
  return (
    <View style={[style, { overflow: 'hidden', backgroundColor: veil }, edge]} {...rest}>
      <BlurView
        intensity={effect === 'clear' ? 40 : 76}
        tint="systemChromeMaterialLight"
        {...(Platform.OS === 'android' ? { blurMethod: 'dimezisBlurViewSdk31Plus' as const } : {})}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

export function GlassGroup({
  children,
  spacing = 8,
  style,
}: {
  children: ReactNode;
  spacing?: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (liquidGlassEnabled()) {
    return (
      <GlassContainer spacing={spacing} style={style}>
        {children}
      </GlassContainer>
    );
  }
  return <View style={style}>{children}</View>;
}
