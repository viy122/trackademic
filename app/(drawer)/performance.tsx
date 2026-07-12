import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Breadcrumb } from '@/components/breadcrumb';
import { SelectDropdown } from '@/components/select-dropdown';
import { EmptyState } from '@/components/empty-state';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError } from '@/lib/api';
import type { PerformanceRecord } from '@/lib/types';
import { useFocusEffect } from 'expo-router';

function scoreColor(score: number | null, maxScore: number) {
  if (score === null) return Brand.textMuted;
  const pct = score / maxScore;
  if (pct >= 0.75) return Brand.success;
  if (pct >= 0.5) return Brand.warning;
  return Brand.danger;
}

export default function PerformanceScreen() {
  const [records, setRecords] = useState<PerformanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schoolYear, setSchoolYear] = useState<string | null>(null);
  const [semester, setSemester] = useState<string | null>(null);
  const [subject, setSubject] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api.get('/api/performance');
      setRecords(data.records);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load performance data.');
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
    () => Array.from(new Set(records.map((r) => r.schoolYear))).sort(),
    [records]
  );
  const semesterOptions = useMemo(
    () => Array.from(new Set(records.map((r) => r.semester))).sort(),
    [records]
  );
  const subjectOptions = useMemo(
    () => Array.from(new Set(records.map((r) => r.courseName))).sort(),
    [records]
  );

  const filtered = records.filter(
    (r) =>
      (!schoolYear || r.schoolYear === schoolYear) &&
      (!semester || r.semester === semester) &&
      (!subject || r.courseName === subject)
  );

  // Per-class totals over the graded (non-null) classwork in the current filter.
  const classSummaries = useMemo(() => {
    const byClass = new Map<
      number,
      { courseName: string; classCode: string; total: number; max: number; graded: number; count: number }
    >();
    for (const r of filtered) {
      const entry =
        byClass.get(r.classId) ??
        { courseName: r.courseName, classCode: r.classCode, total: 0, max: 0, graded: 0, count: 0 };
      entry.count += 1;
      if (r.score !== null) {
        entry.total += r.score;
        entry.max += r.maxScore;
        entry.graded += 1;
      }
      byClass.set(r.classId, entry);
    }
    return Array.from(byClass.values()).sort((a, b) => a.courseName.localeCompare(b.courseName));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [records, schoolYear, semester, subject]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={filtered}
        keyExtractor={(item, idx) => `${item.classId}-${item.classworkTitle}-${idx}`}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.classworkTitle}>{item.classworkTitle}</Text>
              <Text style={styles.classMeta}>
                {item.classCode} · {item.courseName} · {item.type}
              </Text>
            </View>
            <Text style={[styles.score, { color: scoreColor(item.score, item.maxScore) }]}>
              {item.score === null ? '—' : item.score}/{item.maxScore}
            </Text>
          </View>
        )}
        ListHeaderComponent={
          <View style={{ marginBottom: 4 }}>
            <Text style={styles.pageTitle}>My Performance</Text>
            <Breadcrumb segments={['My Performance']} />
            <SelectDropdown
              label="School Year"
              options={schoolYearOptions}
              selected={schoolYear}
              onSelect={setSchoolYear}
              allLabel="All School Years"
            />
            <SelectDropdown
              label="Semester"
              options={semesterOptions}
              selected={semester}
              onSelect={setSemester}
              allLabel="All Semesters"
            />
            <SelectDropdown
              label="Enrolled Subject"
              options={subjectOptions}
              selected={subject}
              onSelect={setSubject}
              allLabel="All Subjects"
            />

            {isLoading ? <SkeletonList count={3} variant="row" /> : null}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {!isLoading && !error && filtered.length === 0 ? (
              <EmptyState
                icon="ribbon-outline"
                title="No classwork records found"
                subtitle="Your grades will appear here once your instructors post them."
              />
            ) : null}

            {classSummaries.length > 0 ? (
              <View style={{ marginTop: 4, marginBottom: 8 }}>
                <Text style={styles.summaryHeading}>Class Summary</Text>
                {classSummaries.map((s) => {
                  const pct = s.max > 0 ? Math.round((s.total / s.max) * 100) : null;
                  return (
                    <View key={s.classCode} style={styles.summaryRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.summaryCourse}>{s.courseName}</Text>
                        <Text style={styles.summaryMeta}>
                          {s.classCode} · {s.graded}/{s.count} graded
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.summaryTotal, { color: scoreColor(pct === null ? null : s.total, Math.max(s.max, 1)) }]}>
                          {s.max > 0 ? `${s.total}/${s.max}` : '—'}
                        </Text>
                        {pct !== null ? <Text style={styles.summaryPct}>{pct}%</Text> : null}
                      </View>
                    </View>
                  );
                })}
                <Text style={styles.summaryHeading}>All Classwork</Text>
              </View>
            ) : null}
          </View>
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
  pageTitle: {
    fontSize: 20,
    fontFamily: Type.bold,
    color: Brand.text,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  classworkTitle: {
    fontFamily: Type.semiBold,
    color: Brand.text,
  },
  classMeta: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: 2,
  },
  score: {
    fontFamily: Type.bold,
    fontSize: 15,
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginTop: 12,
  },
  emptyText: {
    color: Brand.textMuted,
    marginTop: 12,
    textAlign: 'center',
  },
  summaryHeading: {
    fontSize: 15,
    fontFamily: Type.bold,
    color: Brand.text,
    marginTop: 10,
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Brand.navy,
  },
  summaryCourse: {
    fontFamily: Type.bold,
    color: Brand.navy,
  },
  summaryMeta: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: 2,
  },
  summaryTotal: {
    fontFamily: Type.bold,
    fontSize: 16,
  },
  summaryPct: {
    fontFamily: Type.regular,
    fontSize: 12,
    color: Brand.textMuted,
  },
});
