import * as Haptics from 'expo-haptics';

async function fire(run: () => Promise<void>) {
  try {
    await run();
  } catch {
    // Web and some desktops have no haptic engine.
  }
}

export function hapticSelection() {
  return fire(() => Haptics.selectionAsync());
}

export function hapticSuccess() {
  return fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function hapticWarning() {
  return fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}

export function hapticImpact(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'medium') {
  const impact = {
    light: Haptics.ImpactFeedbackStyle.Light,
    medium: Haptics.ImpactFeedbackStyle.Medium,
    heavy: Haptics.ImpactFeedbackStyle.Heavy,
    rigid: Haptics.ImpactFeedbackStyle.Rigid,
    soft: Haptics.ImpactFeedbackStyle.Soft,
  }[style];
  return fire(() => Haptics.impactAsync(impact));
}
