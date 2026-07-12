import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedTabs } from '@/components/animated-tabs';
import { Avatar } from '@/components/avatar';
import { Breadcrumb } from '@/components/breadcrumb';
import { EmptyState } from '@/components/empty-state';
import { PressableScale } from '@/components/pressable-scale';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError, resolveFileUrl } from '@/lib/api';
import type {
  AttendanceRecord,
  Classmate,
  ClassSummary,
  Material,
  StreamPost,
} from '@/lib/types';

type TabKey = 'stream' | 'materials' | 'classmates' | 'attendance';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'stream', label: 'Stream' },
  { key: 'materials', label: 'Learning Materials' },
  { key: 'classmates', label: 'My Classmates' },
  { key: 'attendance', label: 'Attendance' },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

const STATUS_COLORS: Record<string, string> = {
  present: Brand.success,
  late: Brand.warning,
  absent: Brand.danger,
  excused: Brand.textMuted,
};

export default function ClassDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const classId = Number(id);

  const [classInfo, setClassInfo] = useState<ClassSummary | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('stream');
  const [isLoadingHeader, setIsLoadingHeader] = useState(true);
  const [headerError, setHeaderError] = useState<string | null>(null);

  const [streamPosts, setStreamPosts] = useState<StreamPost[] | null>(null);
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [classmates, setClassmates] = useState<Classmate[] | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[] | null>(null);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setHeaderError(null);
      try {
        const data = await api.get(`/api/classes/${classId}`);
        setClassInfo(data.class);
      } catch (err) {
        setHeaderError(err instanceof ApiError ? err.message : 'Failed to load class.');
      } finally {
        setIsLoadingHeader(false);
      }
    })();
  }, [classId]);

  useEffect(() => {
    const alreadyLoaded =
      (activeTab === 'stream' && streamPosts) ||
      (activeTab === 'materials' && materials) ||
      (activeTab === 'classmates' && classmates) ||
      (activeTab === 'attendance' && attendance);
    if (alreadyLoaded) return;

    (async () => {
      setTabError(null);
      setTabLoading(true);
      try {
        if (activeTab === 'stream') {
          const data = await api.get(`/api/classes/${classId}/stream`);
          setStreamPosts(data.posts);
        } else if (activeTab === 'materials') {
          const data = await api.get(`/api/classes/${classId}/materials`);
          setMaterials(data.materials);
        } else if (activeTab === 'classmates') {
          const data = await api.get(`/api/classes/${classId}/classmates`);
          setClassmates(data.classmates);
        } else if (activeTab === 'attendance') {
          const data = await api.get(`/api/classes/${classId}/attendance`);
          setAttendance(data.attendance);
        }
      } catch (err) {
        setTabError(err instanceof ApiError ? err.message : 'Failed to load data.');
      } finally {
        setTabLoading(false);
      }
    })();
  }, [activeTab, classId, streamPosts, materials, classmates, attendance]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {isLoadingHeader ? (
          <SkeletonList count={1} variant="card" />
        ) : headerError ? (
          <Text style={styles.errorText}>{headerError}</Text>
        ) : classInfo ? (
          <View style={styles.headerBlock}>
            <Breadcrumb segments={['Class', 'Class Details']} />
            <Text style={styles.classTitle}>{classInfo.sectionLabel}</Text>
          </View>
        ) : null}

        <AnimatedTabs tabs={TABS} activeKey={activeTab} onChange={setActiveTab} />

        <View style={styles.tabContent}>
          {tabLoading ? (
            <SkeletonList count={3} variant="card" />
          ) : tabError ? (
            <Text style={styles.errorText}>{tabError}</Text>
          ) : activeTab === 'stream' ? (
            <StreamTab posts={streamPosts ?? []} />
          ) : activeTab === 'materials' ? (
            <MaterialsTab materials={materials ?? []} />
          ) : activeTab === 'classmates' ? (
            <ClassmatesTab classmates={classmates ?? []} />
          ) : (
            <AttendanceTab attendance={attendance ?? []} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StreamTab({ posts }: { posts: StreamPost[] }) {
  if (posts.length === 0)
    return <EmptyState icon="chatbubbles-outline" title="No posts yet" subtitle="Your instructor's announcements will appear here." />;
  return (
    <>
      {posts.map((post) => (
        <View key={post.id} style={styles.streamCard}>
          <Text style={styles.streamAuthor}>{post.authorName}</Text>
          <Text style={styles.streamDate}>{formatDate(post.postedAt)}</Text>
          <Text style={styles.streamContent}>{post.content}</Text>
        </View>
      ))}
    </>
  );
}

function MaterialsTab({ materials }: { materials: Material[] }) {
  if (materials.length === 0)
    return <EmptyState icon="folder-open-outline" title="No learning materials yet" subtitle="Files your instructor uploads will show up here." />;
  return (
    <>
      {materials.map((m) => (
        <Pressable
          key={m.id}
          style={styles.materialRow}
          onPress={() => Linking.openURL(resolveFileUrl(m.fileUrl))}>
          <Ionicons name="document-text-outline" size={22} color={Brand.navy} />
          <View style={{ flex: 1 }}>
            <Text style={styles.materialTitle}>{m.title}</Text>
            <Text style={styles.materialDate}>Uploaded {formatDate(m.uploadedAt)}</Text>
          </View>
          <Ionicons name="open-outline" size={18} color={Brand.teal} />
        </Pressable>
      ))}
    </>
  );
}

function ClassmatesTab({ classmates }: { classmates: Classmate[] }) {
  if (classmates.length === 0)
    return <EmptyState icon="people-outline" title="No classmates found" />;
  return (
    <>
      {classmates.map((c) => (
        <View key={c.id} style={styles.classmateRow}>
          <Avatar firstName={c.firstName} lastName={c.lastName} avatarUrl={c.avatarUrl} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.classmateName}>
              {c.firstName} {c.lastName} {c.isYou ? '(You)' : ''}
            </Text>
            <Text style={styles.classmateSrCode}>{c.srCode}</Text>
          </View>
        </View>
      ))}
    </>
  );
}

function AttendanceTab({ attendance }: { attendance: AttendanceRecord[] }) {
  const presentCount = attendance.filter((a) => a.status === 'present').length;
  const lateCount = attendance.filter((a) => a.status === 'late').length;
  const absentCount = attendance.filter((a) => a.status === 'absent').length;
  const attended = presentCount + lateCount;
  const rate = attendance.length > 0 ? Math.round((attended / attendance.length) * 100) : 0;

  return (
    <View>
      <PressableScale style={styles.scanButton} onPress={() => router.push('/scan')}>
        <Ionicons name="qr-code-outline" size={18} color="#fff" />
        <Text style={styles.scanButtonText}>Scan QR to Check In</Text>
      </PressableScale>

      {attendance.length === 0 ? (
        <EmptyState icon="calendar-outline" title="No attendance records yet" subtitle="Check in when your instructor starts a QR session." />
      ) : (
        <>
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: Brand.success }]}>{presentCount}</Text>
              <Text style={styles.summaryLabel}>Present</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: Brand.warning }]}>{lateCount}</Text>
              <Text style={styles.summaryLabel}>Late</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: Brand.danger }]}>{absentCount}</Text>
              <Text style={styles.summaryLabel}>Absent</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: Brand.navy }]}>{rate}%</Text>
              <Text style={styles.summaryLabel}>Attendance</Text>
            </View>
          </View>
          <AttendanceTable attendance={attendance} />
        </>
      )}
    </View>
  );
}

function AttendanceTable({ attendance }: { attendance: AttendanceRecord[] }) {
  return (
    <View style={styles.table}>
      <View style={[styles.tableRow, styles.tableHeaderRow]}>
        <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 1.4 }]}>Date</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 1 }]}>Status</Text>
      </View>
      {attendance.map((a, idx) => (
        <View key={idx} style={styles.tableRow}>
          <Text style={[styles.tableCell, { flex: 1.4 }]}>{formatDate(a.date)}</Text>
          <Text style={[styles.tableCell, { flex: 1, color: STATUS_COLORS[a.status], fontWeight: '700' }]}>
            {a.status.charAt(0).toUpperCase() + a.status.slice(1)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerBlock: {
    marginBottom: 16,
  },
  classTitle: {
    fontSize: 18,
    fontFamily: Type.bold,
    color: Brand.navy,
  },
  tabContent: {
    minHeight: 100,
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
  },
  streamCard: {
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  streamAuthor: {
    fontFamily: Type.bold,
    color: Brand.text,
  },
  streamDate: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginBottom: 8,
  },
  streamContent: {
    fontFamily: Type.regular,
    color: Brand.text,
    lineHeight: 20,
  },
  materialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  materialTitle: {
    fontFamily: Type.semiBold,
    color: Brand.text,
  },
  materialDate: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: 2,
  },
  classmateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  classmateName: {
    fontFamily: Type.semiBold,
    color: Brand.text,
  },
  classmateSrCode: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: 2,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingVertical: 11,
    marginBottom: 14,
  },
  scanButtonText: {
    color: '#fff',
    fontFamily: Type.bold,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Brand.border,
    paddingVertical: 14,
    marginBottom: 14,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 20,
    fontFamily: Type.bold,
  },
  summaryLabel: {
    fontFamily: Type.regular,
    fontSize: 11,
    color: Brand.textMuted,
    marginTop: 2,
  },
  table: {
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Brand.border,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  tableHeaderRow: {
    backgroundColor: Brand.background,
  },
  tableCell: {
    fontFamily: Type.regular,
    fontSize: 13,
    color: Brand.text,
  },
  tableHeaderCell: {
    fontFamily: Type.bold,
    color: Brand.textMuted,
    textTransform: 'uppercase',
    fontSize: 11,
  },
});
