import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/pressable-scale';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError } from '@/lib/api';
import type { Classwork, RosterStudent } from '@/lib/types';

export default function GradeEntryScreen() {
  const { classworkId } = useLocalSearchParams<{ classworkId: string }>();
  const id = Number(classworkId);

  const [classwork, setClasswork] = useState<Classwork | null>(null);
  const [rows, setRows] = useState<RosterStudent[]>([]);
  const [scores, setScores] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get(`/api/teacher/classwork/${id}/grades`);
        setClasswork(data.classwork);
        setRows(data.grades.map((g: any) => ({ ...g, id: g.studentId })));
        const initial: Record<number, string> = {};
        for (const g of data.grades) {
          initial[g.studentId] = g.score === null ? '' : String(g.score);
        }
        setScores(initial);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load grades.');
      }
    })();
  }, [id]);

  const onSave = async () => {
    setIsSaving(true);
    setError(null);
    setSavedAt(null);
    try {
      await api.put(`/api/teacher/classwork/${id}/grades`, {
        grades: rows.map((r) => ({
          studentId: r.id,
          score: scores[r.id]?.trim() === '' || scores[r.id] === undefined ? null : Number(scores[r.id]),
        })),
      });
      setSavedAt(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save grades.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {classwork ? (
          <View style={styles.headerBlock}>
            <Text style={styles.title}>{classwork.title}</Text>
            <Text style={styles.meta}>
              {classwork.type} · out of {classwork.maxScore} points
            </Text>
          </View>
        ) : (
          <SkeletonList count={3} variant="row" />
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {savedAt ? <Text style={styles.savedText}>Saved at {savedAt}</Text> : null}

        {rows.map((r) => (
          <View key={r.id} style={styles.row}>
            <Avatar firstName={r.firstName} lastName={r.lastName} size={38} />
            <View style={{ flex: 1 }}>
              <Text style={styles.studentName}>
                {r.firstName} {r.lastName}
              </Text>
              <Text style={styles.studentMeta}>{r.srCode}</Text>
            </View>
            <TextInput
              style={styles.scoreInput}
              placeholder="—"
              placeholderTextColor={Brand.textMuted}
              keyboardType="numeric"
              value={scores[r.id] ?? ''}
              onChangeText={(v) => setScores((prev) => ({ ...prev, [r.id]: v }))}
            />
            <Text style={styles.maxScore}>/ {classwork?.maxScore ?? ''}</Text>
          </View>
        ))}

        {rows.length > 0 ? (
          <PressableScale style={styles.saveButton} onPress={onSave} disabled={isSaving}>
            {isSaving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>Save Grades</Text>
            )}
          </PressableScale>
        ) : classwork ? (
          <Text style={styles.emptyText}>No students enrolled in this class.</Text>
        ) : null}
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
    paddingBottom: 32,
  },
  headerBlock: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontFamily: Type.bold,
    color: Brand.navy,
  },
  meta: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    marginTop: 4,
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginBottom: 8,
  },
  savedText: {
    color: Brand.success,
    fontFamily: Type.semiBold,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  studentName: {
    fontFamily: Type.semiBold,
    color: Brand.text,
  },
  studentMeta: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
  },
  scoreInput: {
    fontFamily: Type.regular,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    width: 64,
    textAlign: 'center',
    fontSize: 15,
    color: Brand.text,
  },
  maxScore: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    fontSize: 13,
  },
  saveButton: {
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    color: '#fff',
    fontFamily: Type.bold,
  },
  emptyText: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    textAlign: 'center',
    marginTop: 16,
  },
});
