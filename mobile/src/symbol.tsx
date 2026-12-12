import Ionicons from '@expo/vector-icons/Ionicons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

type IonName = ComponentProps<typeof Ionicons>['name'];

/**
 * SF Symbol on iOS. Android and web render the Ionicons fallback because a
 * bare SF Symbol name does not exist on those platforms.
 */
export function AppIcon({
  ios,
  fallback,
  size = 24,
  color,
  style,
}: {
  ios: SFSymbol;
  fallback: IonName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<ViewStyle>;
}) {
  const fallbackTint = typeof color === 'string' ? color : '#1b1929';
  return (
    <SymbolView
      name={ios}
      tintColor={color}
      size={size}
      weight="medium"
      scale="medium"
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
      fallback={<Ionicons name={fallback} size={size} color={fallbackTint} />}
    />
  );
}
