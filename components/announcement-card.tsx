import { StyleSheet, Text, View } from 'react-native';

import { Brand, Radii, Type } from '@/constants/brand';
import type { Announcement } from '@/lib/types';

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{announcement.title}</Text>
      <Text style={styles.date}>{formatDate(announcement.postedAt)}</Text>
      <Text style={styles.body}>{announcement.body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: Brand.teal,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 12,
    backgroundColor: Brand.card,
  },
  title: {
    fontFamily: Type.bold,
    fontSize: 15,
    color: Brand.teal,
    marginBottom: 4,
  },
  date: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginBottom: 8,
  },
  body: {
    fontFamily: Type.regular,
    fontSize: 14,
    color: Brand.text,
    lineHeight: 20,
  },
});
