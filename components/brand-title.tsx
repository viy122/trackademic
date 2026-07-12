import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Brand, Type } from '@/constants/brand';

/** "🎓 Trackademic" wordmark used as the header title on top-level screens. */
export function BrandTitle() {
  return (
    <View style={styles.row}>
      <Ionicons name="school" size={22} color={Brand.navy} />
      <Text style={styles.text}>Trackademic</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  text: {
    fontFamily: Type.bold,
    fontSize: 18,
    color: Brand.navy,
  },
});
