import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  FadeIn,
  FadeInDown,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export const POP_SPRING = {
  damping: 22,
  stiffness: 280,
  mass: 0.8,
  reduceMotion: ReduceMotion.System,
} as const;

export const EXIT_SPRING = {
  damping: 28,
  stiffness: 220,
  mass: 0.85,
  overshootClamping: true,
  reduceMotion: ReduceMotion.System,
} as const;

const PRESS_SPRING = {
  damping: 18,
  stiffness: 420,
  mass: 0.55,
  reduceMotion: ReduceMotion.System,
} as const;

export function enterDown(index = 0) {
  return FadeInDown.delay(Math.min(index, 8) * 40)
    .springify()
    .damping(18)
    .stiffness(220)
    .reduceMotion(ReduceMotion.System);
}

export function enterReveal() {
  return FadeInDown.duration(460).springify().damping(16).stiffness(180).reduceMotion(ReduceMotion.System);
}

export const layoutSpring = LinearTransition.springify()
  .damping(20)
  .stiffness(220)
  .reduceMotion(ReduceMotion.System);

export function Enter({
  index = 0,
  reveal = false,
  children,
}: {
  index?: number;
  reveal?: boolean;
  children: ReactNode;
}) {
  return (
    <Animated.View entering={reveal ? enterReveal() : enterDown(index)} layout={layoutSpring}>
      {children}
    </Animated.View>
  );
}

/** First visit uses `entering`. Later tab focuses ease the same tree back in. */
export function FocusFade({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  const opacity = useSharedValue(1);
  const shift = useSharedValue(0);
  const was = useRef(focused);

  useEffect(() => {
    if (focused && !was.current) {
      opacity.value = 0.01;
      shift.value = 10;
      opacity.value = withTiming(1, { duration: 240, reduceMotion: ReduceMotion.System });
      shift.value = withSpring(0, POP_SPRING);
    }
    was.current = focused;
  }, [focused, opacity, shift]);

  const style = useAnimatedStyle(() => ({
    flex: 1,
    opacity: opacity.value,
    transform: [{ translateY: shift.value }],
  }));

  return (
    <Animated.View entering={FadeIn.duration(240).reduceMotion(ReduceMotion.System)} style={style}>
      {children}
    </Animated.View>
  );
}

export function PressableScale({ disabled, style, onPressIn, onPressOut, ...rest }: PressableProps) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={anim}>
      <Pressable
        {...rest}
        disabled={disabled}
        style={style}
        onPressIn={(event) => {
          if (!disabled) scale.value = withSpring(0.96, PRESS_SPRING);
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          scale.value = withSpring(1, PRESS_SPRING);
          onPressOut?.(event);
        }}
      />
    </Animated.View>
  );
}
