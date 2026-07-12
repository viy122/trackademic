import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Brand, Radii } from '@/constants/brand';

export function Skeleton({
  width = '100%',
  height = 14,
  radius = Radii.sm,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: object;
}) {
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius, backgroundColor: Brand.skeleton },
        animatedStyle,
        style,
      ]}
    />
  );
}

/** Placeholder for a content card (title + two lines). */
export function SkeletonCard() {
  return (
    <View style={styles.card}>
      <Skeleton width="55%" height={16} />
      <Skeleton width="35%" height={11} style={{ marginTop: 8 }} />
      <Skeleton width="90%" height={12} style={{ marginTop: 12 }} />
      <Skeleton width="75%" height={12} style={{ marginTop: 6 }} />
    </View>
  );
}

/** Placeholder for a list row (avatar circle + two lines). */
export function SkeletonRow() {
  return (
    <View style={[styles.card, styles.row]}>
      <Skeleton width={40} height={40} radius={20} />
      <View style={{ flex: 1 }}>
        <Skeleton width="50%" height={13} />
        <Skeleton width="30%" height={11} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
}

export function SkeletonList({ count = 3, variant = 'card' }: { count?: number; variant?: 'card' | 'row' }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) =>
        variant === 'card' ? <SkeletonCard key={i} /> : <SkeletonRow key={i} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 14,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
