import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnnouncementCard } from '@/components/announcement-card';
import { Avatar } from '@/components/avatar';
import { Breadcrumb } from '@/components/breadcrumb';
import { EmptyState } from '@/components/empty-state';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { useAuth } from '@/contexts/auth-context';
import { api, ApiError } from '@/lib/api';
import type { Announcement, User } from '@/lib/types';

export default function HomeScreen() {
  const { student } = useAuth();
  const [dashboardStudent, setDashboardStudent] = useState<User | null>(student);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api.get('/api/dashboard');
      setDashboardStudent(data.student);
      setAnnouncements(data.announcements);
      const notif = await api.get('/api/notifications');
      setUnreadCount(notif.unreadCount);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={load} colors={[Brand.teal]} />}>
        <Breadcrumb segments={['My Dashboard']} />

        {dashboardStudent ? (
          <View style={styles.profileRow}>
            <Pressable
              hitSlop={10}
              accessibilityLabel="Notifications"
              onPress={() => router.push('/notifications')}
              style={styles.bellWrap}>
              <Ionicons name="notifications-outline" size={24} color={Brand.navy} />
              {unreadCount > 0 ? (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
                </View>
              ) : null}
            </Pressable>
            <Avatar
              firstName={dashboardStudent.firstName}
              lastName={dashboardStudent.lastName}
              avatarUrl={dashboardStudent.avatarUrl}
              size={36}
            />
            <Text style={styles.profileName}>
              {dashboardStudent.firstName} {dashboardStudent.lastName}{' '}
              <Text style={styles.profileRole}>(Student)</Text>
            </Text>
          </View>
        ) : null}

        {dashboardStudent ? (
          <Animated.View entering={FadeInDown.duration(350)} style={styles.welcomeCard}>
            <Avatar
              firstName={dashboardStudent.firstName}
              lastName={dashboardStudent.lastName}
              avatarUrl={dashboardStudent.avatarUrl}
              size={64}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.welcomeTitle}>
                Welcome back, {dashboardStudent.firstName} {dashboardStudent.lastName}!
              </Text>
              <Text style={styles.welcomeSubtitle}>
                Glad to see you again. Check your classes, updates, and performance below.
              </Text>
            </View>
          </Animated.View>
        ) : null}

        <Text style={styles.sectionTitle}>📣 Announcement Section</Text>

        {isLoading && announcements.length === 0 ? (
          <SkeletonList count={3} variant="card" />
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : announcements.length === 0 ? (
          <EmptyState
            icon="megaphone-outline"
            title="No announcements yet"
            subtitle="School-wide announcements will show up here."
          />
        ) : (
          announcements.map((a, i) => (
            <Animated.View key={a.id} entering={FadeInDown.delay(i * 60).duration(300)}>
              <AnnouncementCard announcement={a} />
            </Animated.View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  scrollContent: {
    padding: 16,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 12,
    marginBottom: 16,
  },
  profileName: {
    fontFamily: Type.semiBold,
    fontSize: 15,
    color: Brand.text,
    flexShrink: 1,
  },
  profileRole: {
    fontFamily: Type.regular,
    fontSize: 13,
    color: Brand.textMuted,
  },
  bellWrap: {
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    fontFamily: Type.bold,
    color: '#fff',
    fontSize: 10,
  },
  welcomeCard: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 16,
    marginBottom: 20,
  },
  welcomeTitle: {
    fontFamily: Type.bold,
    fontSize: 18,
    color: Brand.navy,
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontFamily: Type.regular,
    fontSize: 13,
    color: Brand.textMuted,
    lineHeight: 18,
  },
  sectionTitle: {
    fontFamily: Type.bold,
    fontSize: 17,
    color: Brand.text,
    marginBottom: 12,
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginTop: 12,
  },
});
