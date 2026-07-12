import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Brand } from '@/constants/brand';

export function BackButton() {
  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={12}
      accessibilityLabel="Go back"
      style={{ paddingHorizontal: 4 }}>
      <Ionicons name="arrow-back" size={22} color={Brand.navy} />
    </Pressable>
  );
}
