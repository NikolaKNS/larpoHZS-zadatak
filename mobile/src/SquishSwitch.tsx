import { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';

const Track = Animated.createAnimatedComponent(Pressable);

function slideDuration(speed: number, stretch: number) {
  return Math.max(140, Math.round((stretch / Math.max(speed, 1)) * 500));
}

export default function SquishSwitch({
  checked,
  onChange,
  label,
  trackColor = '#27272a',
  trackOnColor = '#f5f5f5',
  width = 76,
  height = 38,
  radius = 19,
  speed = 50,
  stretch = 36,
  colorDuration = 320,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  trackColor?: string;
  trackOnColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  speed?: number;
  stretch?: number;
  hoverScale?: number;
  colorDuration?: number;
}) {
  const pad = Math.max(2, Math.round(height * 0.1));
  const rest = height - pad * 2;
  const wide = Math.min(width - pad * 2, rest + stretch);
  const travel = Math.max(0, width - rest - pad * 2);
  const stretchedTravel = Math.max(0, width - wide - pad * 2);
  const duration = slideDuration(speed, stretch);
  const progress = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const squish = useRef(new Animated.Value(0)).current;
  const color = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const ready = useRef(false);

  useEffect(() => {
    const next = checked ? 1 : 0;
    if (!ready.current) {
      ready.current = true;
      progress.setValue(next);
      color.setValue(next);
      return;
    }
    Animated.parallel([
      Animated.timing(progress, { toValue: next, duration, useNativeDriver: false }),
      Animated.timing(color, { toValue: next, duration: colorDuration, useNativeDriver: false }),
      Animated.sequence([
        Animated.timing(squish, { toValue: 1, duration: duration * 0.45, useNativeDriver: false }),
        Animated.timing(squish, { toValue: 0, duration: duration * 0.55, useNativeDriver: false }),
      ]),
    ]).start();
  }, [checked, color, colorDuration, duration, progress, squish]);

  const thumbWidth = squish.interpolate({ inputRange: [0, 1], outputRange: [rest, wide] });
  const translateX = Animated.multiply(
    progress,
    squish.interpolate({ inputRange: [0, 1], outputRange: [travel, stretchedTravel] }),
  );
  const track = color.interpolate({ inputRange: [0, 1], outputRange: [trackColor, trackOnColor] });
  const thumb = color.interpolate({ inputRange: [0, 1], outputRange: ['#f4f2f8', '#1b1929'] });

  return (
    <Track
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: track,
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: thumbWidth,
          height: rest,
          top: pad,
          left: pad,
          borderRadius: radius,
          backgroundColor: thumb,
          transform: [{ translateX }],
        }}
      />
    </Track>
  );
}
