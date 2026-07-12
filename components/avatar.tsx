import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Brand, Type } from '@/constants/brand';

export function Avatar({
  firstName,
  lastName,
  avatarUrl,
  size = 44,
}: {
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  size?: number;
}) {
  const initials = `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase();

  if (avatarUrl) {
    return (
      <Image
        source={{ uri: avatarUrl }}
        style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
      />
    );
  }

  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: Brand.border,
  },
  fallback: {
    backgroundColor: Brand.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: Type.bold,
    color: Brand.card,
  },
});
