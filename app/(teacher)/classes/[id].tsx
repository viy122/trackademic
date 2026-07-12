import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
  Classwork,
  Material,
  RosterStudent,
  StreamPost,
  TeacherAttendanceSession,
  TeacherClass,
} from '@/lib/types';

type TabKey = 'stream' | 'materials' | 'students' | 'attendance' | 'classwork';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'stream', label: 'Stream' },
  { key: 'materials', label: 'Materials' },
  { key: 'students', label: 'Students' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'classwork', label: 'Classwork' },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function TeacherClassDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const classId = Number(id);

  const [classInfo, setClassInfo] = useState<TeacherClass | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('stream');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get('/api/teacher/classes');
        const found = data.classes.find((c: TeacherClass) => c.id === classId);
        setClassInfo(found ?? null);
        if (!found) setError('Class not found.');
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load class.');
      }
    })();
  }, [classId]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {classInfo ? (
          <View style={styles.headerBlock}>
            <Breadcrumb segments={['Class', 'Class Details']} />
            <Text style={styles.classTitle}>{classInfo.sectionLabel}</Text>
            <Text style={styles.classCodeLine}>
              Class Code:{' '}
              <Text style={styles.classCodeValue}>{classInfo.classCode ?? 'Not yet generated'}</Text>
            </Text>
          </View>
        ) : null}

        <AnimatedTabs tabs={TABS} activeKey={activeTab} onChange={setActiveTab} />

        {activeTab === 'stream' ? (
          <StreamTab classId={classId} />
        ) : activeTab === 'materials' ? (
          <MaterialsTab classId={classId} />
        ) : activeTab === 'students' ? (
          <StudentsTab classId={classId} />
        ) : activeTab === 'attendance' ? (
          <AttendanceTab classId={classId} />
        ) : (
          <ClassworkTab classId={classId} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StreamTab({ classId }: { classId: number }) {
  const [posts, setPosts] = useState<StreamPost[] | null>(null);
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/api/teacher/classes/${classId}/stream`);
      setPosts(data.posts);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load stream.');
    }
  }, [classId]);

  useEffect(() => {
    load();
  }, [load]);

  const onPost = async () => {
    if (!content.trim()) return;
    setIsPosting(true);
    setError(null);
    try {
      await api.post(`/api/teacher/classes/${classId}/stream`, { content: content.trim() });
      setContent('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to post.');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <View>
      <View style={styles.composer}>
        <TextInput
          style={styles.composerInput}
          placeholder="Announce something to your class..."
          placeholderTextColor={Brand.textMuted}
          multiline
          value={content}
          onChangeText={setContent}
        />
        <PressableScale style={styles.composerButton} onPress={onPost} disabled={isPosting}>
          {isPosting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.composerButtonText}>Post</Text>
          )}
        </PressableScale>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {posts === null ? (
        <SkeletonList count={2} variant="card" />
      ) : posts.length === 0 ? (
        <EmptyState icon="chatbubbles-outline" title="No posts yet" subtitle="Post an announcement to get your class stream started." />
      ) : (
        posts.map((post) => (
          <View key={post.id} style={styles.itemCard}>
            <Text style={styles.itemTitle}>{post.authorName}</Text>
            <Text style={styles.itemMeta}>{formatDate(post.postedAt)}</Text>
            <Text style={styles.itemBody}>{post.content}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function MaterialsTab({ classId }: { classId: number }) {
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/api/teacher/classes/${classId}/materials`);
      setMaterials(data.materials);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load materials.');
    }
  }, [classId]);

  useEffect(() => {
    load();
  }, [load]);

  const onUpload = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync();
    if (result.canceled) return;
    const file = result.assets[0];

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', file.name);
      if (file.file) {
        // Web: DocumentPicker exposes the browser File object.
        formData.append('file', file.file, file.name);
      } else {
        // Native: pass the React Native file descriptor.
        formData.append('file', {
          uri: file.uri,
          name: file.name,
          type: file.mimeType ?? 'application/octet-stream',
        } as any);
      }
      await api.upload(`/api/teacher/classes/${classId}/materials`, formData);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <View>
      <PressableScale style={styles.primaryButton} onPress={onUpload} disabled={isUploading}>
        {isUploading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.primaryButtonText}>⬆ Upload File</Text>
        )}
      </PressableScale>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {materials === null ? (
        <SkeletonList count={2} variant="row" />
      ) : materials.length === 0 ? (
        <EmptyState icon="folder-open-outline" title="No learning materials yet" subtitle="Upload the first file for your class." />
      ) : (
        materials.map((m) => (
          <Pressable
            key={m.id}
            style={styles.materialRow}
            onPress={() => Linking.openURL(resolveFileUrl(m.fileUrl))}>
            <Ionicons name="document-text-outline" size={22} color={Brand.navy} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{m.title}</Text>
              <Text style={styles.itemMeta}>Uploaded {formatDate(m.uploadedAt)}</Text>
            </View>
            <Ionicons name="open-outline" size={18} color={Brand.teal} />
          </Pressable>
        ))
      )}
    </View>
  );
}

function StudentsTab({ classId }: { classId: number }) {
  const [students, setStudents] = useState<RosterStudent[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get(`/api/teacher/classes/${classId}/students`);
        setStudents(data.students);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load students.');
      }
    })();
  }, [classId]);

  if (error) return <Text style={styles.errorText}>{error}</Text>;
  if (students === null) return <SkeletonList count={3} variant="row" />;
  if (students.length === 0)
    return <EmptyState icon="people-outline" title="No students enrolled yet" subtitle="Share your class code so students can join." />;

  return (
    <View>
      {students.map((s) => (
        <View key={s.id} style={styles.materialRow}>
          <Avatar firstName={s.firstName} lastName={s.lastName} avatarUrl={s.avatarUrl} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>
              {s.firstName} {s.lastName}
            </Text>
            <Text style={styles.itemMeta}>{s.srCode}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function AttendanceTab({ classId }: { classId: number }) {
  const [sessions, setSessions] = useState<TeacherAttendanceSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/api/teacher/classes/${classId}/attendance`);
      setSessions(data.sessions);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load attendance.');
    }
  }, [classId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onStart = async () => {
    setIsStarting(true);
    setError(null);
    try {
      const data = await api.post(`/api/teacher/classes/${classId}/attendance/start`);
      router.push({
        pathname: '/classes/session/[sessionId]',
        params: { sessionId: String(data.sessionId) },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to start session.');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <View>
      <PressableScale style={styles.primaryButton} onPress={onStart} disabled={isStarting}>
        {isStarting ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.primaryButtonText}>▶ Start Attendance (QR)</Text>
        )}
      </PressableScale>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {sessions === null ? (
        <SkeletonList count={2} variant="card" />
      ) : sessions.length === 0 ? (
        <EmptyState icon="calendar-outline" title="No attendance sessions yet" subtitle="Start a QR session when your class begins." />
      ) : (
        sessions.map((s) => (
          <Pressable
            key={s.id}
            style={styles.itemCard}
            onPress={() =>
              router.push({
                pathname: '/classes/session/[sessionId]',
                params: { sessionId: String(s.id) },
              })
            }>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.itemTitle}>{formatDate(s.date)}</Text>
              <Text style={[styles.sessionBadge, s.isOpen ? styles.badgeOpen : styles.badgeClosed]}>
                {s.isOpen ? 'OPEN' : 'Closed'}
              </Text>
            </View>
            {s.records && s.records.length > 0 ? (
              <Text style={styles.itemMeta}>
                {s.records.filter((r) => r.status === 'present').length} present ·{' '}
                {s.records.filter((r) => r.status === 'late').length} late ·{' '}
                {s.records.filter((r) => r.status === 'absent').length} absent
              </Text>
            ) : (
              <Text style={styles.itemMeta}>No check-ins yet</Text>
            )}
          </Pressable>
        ))
      )}
    </View>
  );
}

function ClassworkTab({ classId }: { classId: number }) {
  const [classwork, setClasswork] = useState<Classwork[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Activity');
  const [maxScore, setMaxScore] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/api/teacher/classes/${classId}/classwork`);
      setClasswork(data.classwork);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load classwork.');
    }
  }, [classId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onCreate = async () => {
    if (!title.trim() || !maxScore.trim()) {
      setError('Title and max score are required.');
      return;
    }
    setIsCreating(true);
    setError(null);
    try {
      await api.post(`/api/teacher/classes/${classId}/classwork`, {
        title: title.trim(),
        type,
        maxScore: Number(maxScore),
      });
      setTitle('');
      setMaxScore('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create classwork.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <View>
      <View style={styles.itemCard}>
        <Text style={styles.itemTitle}>New classwork</Text>
        <TextInput
          style={styles.inlineInput}
          placeholder="Title (e.g. HTML Activity 1)"
          placeholderTextColor={Brand.textMuted}
          value={title}
          onChangeText={setTitle}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {['Activity', 'Quiz', 'Exam', 'Project'].map((t) => (
            <Pressable
              key={t}
              style={[styles.typeChip, type === t && styles.typeChipActive]}
              onPress={() => setType(t)}>
              <Text style={[styles.typeChipText, type === t && styles.typeChipTextActive]}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          style={styles.inlineInput}
          placeholder="Max score (e.g. 20)"
          placeholderTextColor={Brand.textMuted}
          keyboardType="numeric"
          value={maxScore}
          onChangeText={setMaxScore}
        />
        <PressableScale style={styles.primaryButton} onPress={onCreate} disabled={isCreating}>
          {isCreating ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.primaryButtonText}>Add Classwork</Text>
          )}
        </PressableScale>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {classwork === null ? (
        <SkeletonList count={2} variant="row" />
      ) : classwork.length === 0 ? (
        <EmptyState icon="clipboard-outline" title="No classwork yet" subtitle="Create an activity, quiz, or exam above." />
      ) : (
        classwork.map((cw) => (
          <Pressable
            key={cw.id}
            style={styles.materialRow}
            onPress={() =>
              router.push({
                pathname: '/classes/classwork/[classworkId]',
                params: { classworkId: String(cw.id) },
              })
            }>
            <Ionicons name="clipboard-outline" size={22} color={Brand.navy} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{cw.title}</Text>
              <Text style={styles.itemMeta}>
                {cw.type} · {cw.maxScore} pts
              </Text>
            </View>
            <Text style={{ color: Brand.teal, fontFamily: Type.semiBold, fontSize: 13 }}>Grades ›</Text>
          </Pressable>
        ))
      )}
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
  classCodeLine: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    marginTop: 4,
    fontSize: 13,
  },
  classCodeValue: {
    color: Brand.teal,
    fontFamily: Type.bold,
    letterSpacing: 1,
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginBottom: 8,
  },
  composer: {
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 12,
    marginBottom: 14,
  },
  composerInput: {
    fontFamily: Type.regular,
    minHeight: 60,
    fontSize: 14,
    color: Brand.text,
    textAlignVertical: 'top',
    marginBottom: 8,
  },
  composerButton: {
    alignSelf: 'flex-end',
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  composerButtonText: {
    color: '#fff',
    fontFamily: Type.bold,
  },
  primaryButton: {
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 14,
  },
  primaryButtonText: {
    color: '#fff',
    fontFamily: Type.bold,
  },
  itemCard: {
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  itemTitle: {
    fontFamily: Type.bold,
    color: Brand.text,
  },
  itemMeta: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: 2,
    marginBottom: 4,
  },
  itemBody: {
    fontFamily: Type.regular,
    color: Brand.text,
    lineHeight: 20,
    marginTop: 4,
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
  sessionBadge: {
    fontSize: 11,
    fontFamily: Type.bold,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  badgeOpen: {
    backgroundColor: '#DCFCE7',
    color: Brand.success,
  },
  badgeClosed: {
    backgroundColor: Brand.border,
    color: Brand.textMuted,
  },
  inlineInput: {
    fontFamily: Type.regular,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: Brand.text,
    marginTop: 8,
    marginBottom: 10,
  },
  typeChip: {
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  typeChipActive: {
    backgroundColor: Brand.navy,
    borderColor: Brand.navy,
  },
  typeChipText: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.text,
  },
  typeChipTextActive: {
    color: Brand.card,
    fontFamily: Type.semiBold,
  },
});
