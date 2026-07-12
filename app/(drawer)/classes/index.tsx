import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Breadcrumb } from '@/components/breadcrumb';
import { SelectDropdown } from '@/components/select-dropdown';
import { ClassCard } from '@/components/class-card';
import { EmptyState } from '@/components/empty-state';
import { PressableScale } from '@/components/pressable-scale';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError } from '@/lib/api';
import type { ClassSummary } from '@/lib/types';
import { useFocusEffect } from 'expo-router';

export default function MyClassesScreen() {
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schoolYear, setSchoolYear] = useState<string | null>(null);
  const [semester, setSemester] = useState<string | null>(null);

  const [isJoinModalVisible, setJoinModalVisible] = useState(false);
  const [classCode, setClassCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api.get('/api/classes');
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

  const schoolYearOptions = useMemo(
    () => Array.from(new Set(classes.map((c) => c.schoolYear))).sort(),
    [classes]
  );
  const semesterOptions = useMemo(
    () => Array.from(new Set(classes.map((c) => c.semester))).sort(),
    [classes]
  );

  const filteredClasses = classes.filter(
    (c) => (!schoolYear || c.schoolYear === schoolYear) && (!semester || c.semester === semester)
  );

  const onJoin = async () => {
    if (!classCode.trim()) {
      setJoinError('Please enter a class code.');
      return;
    }
    setJoinError(null);
    setIsJoining(true);
    try {
      await api.post('/api/classes/join', { classCode: classCode.trim() });
      setJoinModalVisible(false);
      setClassCode('');
      await load();
    } catch (err) {
      setJoinError(err instanceof ApiError ? err.message : 'Failed to join class.');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={filteredClasses}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
            <ClassCard classItem={item} />
          </Animated.View>
        )}
        ListHeaderComponent={
          <View style={{ marginBottom: 4 }}>
            <Text style={styles.pageTitle}>My Classes</Text>
            <Breadcrumb segments={['Class', 'My Classes']} />

            <SelectDropdown
              options={schoolYearOptions}
              selected={schoolYear}
              onSelect={setSchoolYear}
              allLabel="All School Years"
            />
            <SelectDropdown
              options={semesterOptions}
              selected={semester}
              onSelect={setSemester}
              allLabel="All Semesters"
            />

            <PressableScale style={styles.joinButton} onPress={() => setJoinModalVisible(true)}>
              <Text style={styles.joinButtonText}>+ Join Class</Text>
            </PressableScale>

            {isLoading ? <SkeletonList count={2} variant="card" /> : null}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {!isLoading && !error && filteredClasses.length === 0 ? (
              <EmptyState
                icon="school-outline"
                title="No classes found"
                subtitle="Join a class using the class code from your instructor."
              />
            ) : null}
          </View>
        }
      />

      <Modal visible={isJoinModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Join your respective class!</Text>
            <Text style={styles.modalLabel}>Class Code</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter Class Code"
              placeholderTextColor={Brand.textMuted}
              autoCapitalize="none"
              value={classCode}
              onChangeText={setClassCode}
            />
            {joinError ? <Text style={styles.errorText}>{joinError}</Text> : null}

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalButton, styles.closeButton]}
                onPress={() => {
                  setJoinModalVisible(false);
                  setJoinError(null);
                  setClassCode('');
                }}>
                <Text style={styles.closeButtonText}>Close</Text>
              </Pressable>
              <Pressable style={[styles.modalButton, styles.joinConfirmButton]} onPress={onJoin} disabled={isJoining}>
                {isJoining ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.joinConfirmText}>Join</Text>
                )}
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
  joinButton: {
    alignSelf: 'flex-end',
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 8,
    marginBottom: 16,
  },
  joinButtonText: {
    fontFamily: Type.bold,
    color: '#fff',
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
  },
  modalTitle: {
    fontFamily: Type.bold,
    fontSize: 17,
    color: Brand.text,
    marginBottom: 16,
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
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  modalButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 6,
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
  joinConfirmButton: {
    backgroundColor: Brand.teal,
  },
  joinConfirmText: {
    fontFamily: Type.semiBold,
    color: '#fff',
  },
});
