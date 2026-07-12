import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Brand, Type } from '@/constants/brand';

/** Web-style breadcrumb line: 🏠 / Segment / Segment */
export function Breadcrumb({ segments }: { segments: string[] }) {
  return (
    <View style={styles.row}>
      <Ionicons name="home-outline" size={13} color={Brand.textMuted} />
      {segments.map((s, i) => (
        <Text key={i} style={styles.segment}>
          <Text style={styles.slash}> / </Text>
          {s}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  segment: {
    fontFamily: Type.regular,
    fontSize: 12.5,
    color: Brand.textMuted,
  },
  slash: {
    color: Brand.border,
  },
});
