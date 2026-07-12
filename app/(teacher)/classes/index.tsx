import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Breadcrumb } from '@/components/breadcrumb';
import { EmptyState } from '@/components/empty-state';
import { PressableScale } from '@/components/pressable-scale';
import { SelectDropdown } from '@/components/select-dropdown';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError } from '@/lib/api';
import type { TeacherClass } from '@/lib/types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SEMESTERS = ['First Semester', 'Second Semester'];

export default function TeacherClassesScreen() {
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create-class modal state
  const [isCreateVisible, setCreateVisible] = useState(false);
  const [courseName, setCourseName] = useState('');
  const [sectionLabel, setSectionLabel] = useState('');
  const [schoolYear, setSchoolYear] = useState('2025-2026');
  const [semester, setSemester] = useState<string | null>('First Semester');
  const [schedDay, setSchedDay] = useState('Monday');
  const [schedStart, setSchedStart] = useState('');
  const [schedEnd, setSchedEnd] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Class-code modal state
  const [codeModalClass, setCodeModalClass] = useState<TeacherClass | null>(null);
  const [codeValue, setCodeValue] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Attendance quick-start state
  const [startingClassId, setStartingClassId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api.get('/api/teacher/classes');
      setClasses(data.classes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load classes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const resetCreateForm = () => {
    setCourseName('');
    setSectionLabel('');
    setSchedStart('');
    setSchedEnd('');
    setCreateError(null);
  };

  const onCreate = async () => {
    if (!courseName.trim() || !sectionLabel.trim() || !schoolYear.trim() || !semester) {
      setCreateError('Please fill in course name, section, school year, and semester.');
      return;
    }
    setCreateError(null);
    setIsCreating(true);
    try {
      const schedule =
        schedStart.trim() && schedEnd.trim()
          ? [{ day: schedDay, start: schedStart.trim(), end: schedEnd.trim() }]
          : [];
      await api.post('/api/teacher/classes', {
        courseName: courseName.trim(),
        sectionLabel: sectionLabel.trim(),
        schoolYear: schoolYear.trim(),
        semester,
        schedule,
      });
      setCreateVisible(false);
      resetCreateForm();
      await load();
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Failed to create class.');
    } finally {
      setIsCreating(false);
    }
  };

  const onOpenCodeModal = async (classItem: TeacherClass) => {
    setCodeModalClass(classItem);
    setCodeError(null);
    if (classItem.classCode) {
      setCodeValue(classItem.classCode);
      return;
    }
    // Newly created class: generate the code now.
    setCodeValue(null);
    setIsGenerating(true);
    try {
      const data = await api.post(`/api/teacher/classes/${classItem.id}/generate-code`);
      setCodeValue(data.classCode);
      await load();
    } catch (err) {
      setCodeError(err instanceof ApiError ? err.message : 'Failed to generate class code.');
    } finally {
      setIsGenerating(false);
    }
  };

  const onStartAttendance = async (classItem: TeacherClass) => {
    setStartingClassId(classItem.id);
    setError(null);
    try {
      const data = await api.post(`/api/teacher/classes/${classItem.id}/attendance/start`);
      router.push({
        pathname: '/classes/session/[sessionId]',
        params: { sessionId: String(data.sessionId) },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to start attendance session.');
    } finally {
      setStartingClassId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={classes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={[styles.cardHeader, item.status === 'archived' && styles.cardHeaderArchived]}>
              <Text style={styles.courseTitle}>{item.sectionLabel}</Text>
              <Text style={styles.infoLine}>
                <Text style={styles.infoLabel}>Class Code: </Text>
                {item.classCode ?? 'Not yet generated'}
              </Text>
              <Text style={styles.infoLine}>
                <Text style={styles.infoLabel}>S.Y / Semester: </Text>
                {item.schoolYear} | {item.semester}
              </Text>
              <Text style={styles.infoLine}>
                <Text style={styles.infoLabel}>Students: </Text>
                {item.studentCount}
              </Text>
            </View>
            <View style={styles.cardBody}>
              {item.schedule.length > 0 ? (
                <>
                  <Text style={styles.scheduleLabel}>Schedule:</Text>
                  {item.schedule.map((s, idx) => (
                    <Text key={idx} style={styles.scheduleLine}>
                      {s.day}: {s.start} - {s.end}
                    </Text>
                  ))}
                </>
              ) : null}

              <View style={styles.actionRow}>
                <PressableScale
                  style={[styles.actionButton, styles.codeButton]}
                  onPress={() => onOpenCodeModal(item)}>
                  <Ionicons name="key-outline" size={15} color={Brand.navy} />
                  <Text style={styles.codeButtonText}>
                    {item.classCode ? 'View Class Code' : 'Generate Class Code'}
                  </Text>
                </PressableScale>
                <PressableScale
                  style={[styles.actionButton, styles.qrButton]}
                  onPress={() => onStartAttendance(item)}
                  disabled={startingClassId === item.id}>
                  {startingClassId === item.id ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="qr-code-outline" size={15} color="#fff" />
                      <Text style={styles.qrButtonText}>Attendance QR</Text>
                    </>
                  )}
                </PressableScale>
              </View>

              <PressableScale
                style={styles.manageButton}
                onPress={() =>
                  router.push({ pathname: '/classes/[id]', params: { id: String(item.id) } })
                }>
                <Text style={styles.manageButtonText}>Manage Class</Text>
              </PressableScale>
            </View>
          </View>
        )}
        ListHeaderComponent={
          <View style={{ marginBottom: 4 }}>
            <Text style={styles.pageTitle}>My Classes</Text>
            <Breadcrumb segments={['Class', 'My Classes']} />
            <PressableScale style={styles.createButton} onPress={() => setCreateVisible(true)}>
              <Text style={styles.createButtonText}>+ Create Class</Text>
            </PressableScale>
            {isLoading ? <SkeletonList count={2} variant="card" /> : null}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {!isLoading && !error && classes.length === 0 ? (
              <EmptyState
                icon="school-outline"
                title="No classes yet"
                subtitle="Create your first class, then generate a class code to share with students."
              />
            ) : null}
          </View>
        }
      />

      {/* Create class */}
      <Modal visible={isCreateVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>Create a class</Text>

              <Text style={styles.modalLabel}>Course Name</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Web Systems and Technologies"
                placeholderTextColor={Brand.textMuted}
                value={courseName}
                onChangeText={setCourseName}
              />
              <Text style={styles.modalLabel}>Section Label</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Web Systems - BSIT BA-3102"
                placeholderTextColor={Brand.textMuted}
                value={sectionLabel}
                onChangeText={setSectionLabel}
              />
              <Text style={styles.modalLabel}>School Year</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. 2025-2026"
                placeholderTextColor={Brand.textMuted}
                value={schoolYear}
                onChangeText={setSchoolYear}
              />
              <SelectDropdown
                label="Semester"
                options={SEMESTERS}
                selected={semester}
                onSelect={setSemester}
                placeholder="Select semester…"
              />

              <Text style={styles.modalLabel}>Schedule (optional)</Text>
              <View style={styles.dayRow}>
                {DAYS.map((d) => (
                  <Pressable
                    key={d}
                    style={[styles.dayChip, schedDay === d && styles.dayChipActive]}
                    onPress={() => setSchedDay(d)}>
                    <Text style={[styles.dayChipText, schedDay === d && styles.dayChipTextActive]}>
                      {d.slice(0, 3)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.timeRow}>
                <TextInput
                  style={[styles.modalInput, { flex: 1 }]}
                  placeholder="01:00 PM"
                  placeholderTextColor={Brand.textMuted}
                  value={schedStart}
                  onChangeText={setSchedStart}
                />
                <Text style={{ color: Brand.textMuted, fontFamily: Type.regular }}>to</Text>
                <TextInput
                  style={[styles.modalInput, { flex: 1 }]}
                  placeholder="03:00 PM"
                  placeholderTextColor={Brand.textMuted}
                  value={schedEnd}
                  onChangeText={setSchedEnd}
                />
              </View>

              {createError ? <Text style={styles.errorText}>{createError}</Text> : null}

              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.modalButton, styles.closeButton]}
                  onPress={() => {
                    setCreateVisible(false);
                    resetCreateForm();
                  }}>
                  <Text style={styles.closeButtonText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalButton, styles.confirmButton]}
                  onPress={onCreate}
                  disabled={isCreating}>
                  {isCreating ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.confirmButtonText}>Create</Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Class code (generate / view) */}
      <Modal visible={codeModalClass !== null} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Class Code</Text>
            <Text style={styles.codeCourse}>{codeModalClass?.courseName}</Text>

            {isGenerating ? (
              <ActivityIndicator color={Brand.teal} style={{ marginVertical: 24 }} />
            ) : codeError ? (
              <Text style={styles.errorText}>{codeError}</Text>
            ) : codeValue ? (
              <>
                <Text style={styles.codeValue}>{codeValue}</Text>
                <Text style={styles.codeHint}>
                  Share this code with your students so they can join the class.
                </Text>
              </>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => {
                  setCodeModalClass(null);
                  setCodeValue(null);
                }}>
                <Text style={styles.confirmButtonText}>Done</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  pageTitle: {
    fontFamily: Type.bold,
    fontSize: 20,
    color: Brand.text,
    marginBottom: 6,
  },
  createButton: {
    alignSelf: 'flex-end',
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 16,
  },
  createButtonText: {
    fontFamily: Type.bold,
    color: '#fff',
  },
  card: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  cardHeader: {
    backgroundColor: Brand.navy,
    padding: 14,
  },
  cardHeaderArchived: {
    backgroundColor: Brand.textMuted,
  },
  courseTitle: {
    fontFamily: Type.bold,
    color: Brand.card,
    fontSize: 15,
    marginBottom: 6,
  },
  infoLine: {
    fontFamily: Type.regular,
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12.5,
    marginBottom: 2,
  },
  infoLabel: {
    fontFamily: Type.bold,
  },
  cardBody: {
    padding: 14,
  },
  scheduleLabel: {
    fontFamily: Type.bold,
    color: Brand.text,
    marginBottom: 4,
  },
  scheduleLine: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    fontSize: 13,
    marginBottom: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radii.sm + 2,
    paddingVertical: 9,
  },
  codeButton: {
    borderWidth: 1.5,
    borderColor: Brand.navy,
  },
  codeButtonText: {
    fontFamily: Type.semiBold,
    color: Brand.navy,
    fontSize: 12.5,
  },
  qrButton: {
    backgroundColor: Brand.navy,
  },
  qrButtonText: {
    fontFamily: Type.semiBold,
    color: '#fff',
    fontSize: 12.5,
  },
  manageButton: {
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingVertical: 8,
    alignItems: 'center',
  },
  manageButtonText: {
    fontFamily: Type.bold,
    color: Brand.teal,
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    padding: 20,
    maxHeight: '85%',
  },
  modalTitle: {
    fontFamily: Type.bold,
    fontSize: 17,
    color: Brand.text,
    marginBottom: 12,
  },
  modalLabel: {
    fontFamily: Type.regular,
    fontSize: 13,
    color: Brand.textMuted,
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Type.regular,
    fontSize: 15,
    color: Brand.text,
    marginBottom: 12,
  },
  dayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  dayChip: {
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dayChipActive: {
    backgroundColor: Brand.navy,
    borderColor: Brand.navy,
  },
  dayChipText: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.text,
  },
  dayChipTextActive: {
    fontFamily: Type.semiBold,
    color: Brand.card,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  codeCourse: {
    fontFamily: Type.semiBold,
    color: Brand.textMuted,
    marginBottom: 6,
  },
  codeValue: {
    fontFamily: Type.bold,
    fontSize: 32,
    color: Brand.teal,
    textAlign: 'center',
    letterSpacing: 4,
    marginVertical: 14,
  },
  codeHint: {
    fontFamily: Type.regular,
    fontSize: 13,
    color: Brand.textMuted,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  modalButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.sm,
    minWidth: 80,
    alignItems: 'center',
  },
  closeButton: {
    backgroundColor: Brand.textMuted,
  },
  closeButtonText: {
    fontFamily: Type.semiBold,
    color: '#fff',
  },
  confirmButton: {
    backgroundColor: Brand.teal,
  },
  confirmButtonText: {
    fontFamily: Type.semiBold,
    color: '#fff',
  },
});
