import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError } from '@/lib/api';
import type { AppNotification } from '@/lib/types';

const TYPE_ICONS: Record<AppNotification['type'], keyof typeof Ionicons.glyphMap> = {
  material: 'document-text-outline',
  stream: 'chatbubble-ellipses-outline',
  grade: 'ribbon-outline',
  attendance: 'checkmark-done-outline',
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const data = await api.get('/api/notifications');
          setNotifications(data.notifications);
          if (data.unreadCount > 0) {
            // Opening the screen marks everything read.
            await api.post('/api/notifications/read');
          }
        } catch (err) {
          setError(err instanceof ApiError ? err.message : 'Failed to load notifications.');
        } finally {
          setIsLoading(false);
        }
      })();
    }, [])
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={[styles.row, !item.isRead && styles.rowUnread]}>
            <View style={styles.iconWrap}>
              <Ionicons name={TYPE_ICONS[item.type]} size={20} color={Brand.navy} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.title}</Text>
              {item.body ? <Text style={styles.body}>{item.body}</Text> : null}
              <Text style={styles.meta}>
                {item.courseName ? `${item.courseName} · ` : ''}
                {formatDateTime(item.createdAt)}
              </Text>
            </View>
            {!item.isRead ? <View style={styles.unreadDot} /> : null}
          </View>
        )}
        ListHeaderComponent={
          <>
            {isLoading ? <SkeletonList count={4} variant="row" /> : null}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {!isLoading && !error && notifications.length === 0 ? (
              <EmptyState
                icon="notifications-off-outline"
                title="No notifications yet"
                subtitle="You'll be notified about new materials, posts, and grades."
              />
            ) : null}
          </>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  listContent: {
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  rowUnread: {
    borderColor: Brand.teal,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Brand.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Type.bold,
    color: Brand.text,
  },
  body: {
    fontFamily: Type.regular,
    color: Brand.text,
    fontSize: 13,
    marginTop: 2,
  },
  meta: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Brand.teal,
    alignSelf: 'center',
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginTop: 12,
  },
  emptyText: {
    color: Brand.textMuted,
    marginTop: 24,
    textAlign: 'center',
  },
});
