import { Ionicons } from '@expo/vector-icons';
import { DrawerActions } from '@react-navigation/native';
import { useNavigation } from 'expo-router';
import { Pressable } from 'react-native';

import { Brand } from '@/constants/brand';

export function DrawerMenuButton() {
  const navigation = useNavigation();
  return (
    <Pressable
      onPress={() => navigation.dispatch(DrawerActions.toggleDrawer())}
      hitSlop={12}
      accessibilityLabel="Open navigation menu"
      style={{ paddingHorizontal: 4 }}>
      <Ionicons name="menu" size={24} color={Brand.navy} />
    </Pressable>
  );
}
