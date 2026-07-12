import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/pressable-scale';
import { SkeletonList } from '@/components/skeleton';
import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError } from '@/lib/api';
import type { RosterStudent, TeacherAttendanceSession } from '@/lib/types';

/** Live countdown to the QR token expiry: mm:ss text + draining progress bar. */
function TokenCountdown({ expiresAt, ttlMs }: { expiresAt: string; ttlMs: number }) {
  const [remainingMs, setRemainingMs] = useState(() => new Date(expiresAt).getTime() - Date.now());

  useEffect(() => {
    const tick = () => setRemainingMs(new Date(expiresAt).getTime() - Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const clamped = Math.max(0, remainingMs);
  const fraction = Math.min(1, clamped / ttlMs);
  const minutes = Math.floor(clamped / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const isLow = clamped < 60000;

  return (
    <View style={styles.countdownWrap}>
      <View style={styles.countdownTrack}>
        <View
          style={[
            styles.countdownFill,
            { width: `${fraction * 100}%` as const, backgroundColor: isLow ? Brand.danger : Brand.teal },
          ]}
        />
      </View>
      <Text style={[styles.countdownText, isLow && { color: Brand.danger }]}>
        {clamped === 0
          ? 'QR expired — tap Refresh QR'
          : `Expires in ${minutes}:${String(seconds).padStart(2, '0')}`}
      </Text>
    </View>
  );
}

const POLL_MS = 3000;

const STATUS_COLORS: Record<string, string> = {
  present: Brand.success,
  late: Brand.warning,
  absent: Brand.danger,
  excused: Brand.textMuted,
};

const STATUS_CYCLE = ['present', 'late', 'absent', 'excused'] as const;

export default function AttendanceSessionScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const id = Number(sessionId);

  const [session, setSession] = useState<TeacherAttendanceSession | null>(null);
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/api/teacher/attendance/${id}`);
      setSession(data.session);
      setStudents(data.students);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load session.');
    }
  }, [id]);

  useEffect(() => {
    load();
    pollRef.current = setInterval(load, POLL_MS);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [load]);

  const onRefreshQr = async () => {
    setIsBusy(true);
    try {
      await api.post(`/api/teacher/attendance/${id}/refresh`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to refresh QR.');
    } finally {
      setIsBusy(false);
    }
  };

  const onClose = async () => {
    setIsBusy(true);
    try {
      await api.post(`/api/teacher/attendance/${id}/close`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to close session.');
    } finally {
      setIsBusy(false);
    }
  };

  const onCycleStatus = async (student: RosterStudent) => {
    const current = student.status ?? 'absent';
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(current as any) + 1) % STATUS_CYCLE.length];
    try {
      await api.patch(`/api/teacher/attendance/${id}/records/${student.id}`, { status: next });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status.');
    }
  };

  const checkedInCount = students.filter((s) => s.status === 'present' || s.status === 'late').length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {session === null ? (
          <SkeletonList count={2} variant="card" />
        ) : session.isOpen && session.qrToken ? (
          <View style={styles.qrCard}>
            <Text style={styles.qrTitle}>Scan to check in</Text>
            <View style={styles.qrBox}>
              <QRCode value={session.qrToken} size={220} />
            </View>
            {session.tokenExpiresAt ? (
              <TokenCountdown expiresAt={session.tokenExpiresAt} ttlMs={5 * 60 * 1000} />
            ) : null}
            <Text style={styles.manualLabel}>No camera? Enter this code manually:</Text>
            <Text style={styles.manualCode}>{session.manualCode}</Text>
            <View style={styles.qrActions}>
              <PressableScale style={[styles.actionButton, styles.refreshButton]} onPress={onRefreshQr} disabled={isBusy}>
                <Text style={styles.actionButtonText}>Refresh QR</Text>
              </PressableScale>
              <PressableScale style={[styles.actionButton, styles.closeButton]} onPress={onClose} disabled={isBusy}>
                <Text style={styles.actionButtonText}>Close Session</Text>
              </PressableScale>
            </View>
          </View>
        ) : (
          <View style={styles.closedCard}>
            <Text style={styles.closedText}>This session is closed.</Text>
            <Text style={styles.closedSub}>
              Students who didn’t check in were marked absent. Tap a student to change their status.
            </Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>
          Students ({checkedInCount}/{students.length} checked in)
        </Text>
        {students.map((s) => (
          <Pressable key={s.id} style={styles.studentRow} onPress={() => onCycleStatus(s)}>
            <Avatar firstName={s.firstName} lastName={s.lastName} size={38} />
            <View style={{ flex: 1 }}>
              <Text style={styles.studentName}>
                {s.firstName} {s.lastName}
              </Text>
              <Text style={styles.studentMeta}>{s.srCode}</Text>
            </View>
            <Text
              style={[
                styles.statusText,
                { color: s.status ? STATUS_COLORS[s.status] : Brand.textMuted },
              ]}>
              {s.status ? s.status.charAt(0).toUpperCase() + s.status.slice(1) : 'Waiting…'}
            </Text>
          </Pressable>
        ))}
        {students.length > 0 ? (
          <Text style={styles.hint}>Tip: tap a student to cycle present → late → absent → excused.</Text>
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
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginBottom: 8,
  },
  qrCard: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  qrTitle: {
    fontSize: 17,
    fontFamily: Type.bold,
    color: Brand.navy,
    marginBottom: 14,
  },
  qrBox: {
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: Radii.sm + 2,
  },
  manualLabel: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    fontSize: 12,
    marginTop: 14,
  },
  manualCode: {
    fontSize: 26,
    fontFamily: Type.bold,
    color: Brand.teal,
    letterSpacing: 4,
    marginTop: 4,
  },
  countdownWrap: {
    width: '100%',
    marginTop: 14,
    alignItems: 'center',
  },
  countdownTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    backgroundColor: Brand.border,
    overflow: 'hidden',
  },
  countdownFill: {
    height: '100%',
    borderRadius: 3,
  },
  countdownText: {
    fontFamily: Type.semiBold,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: 6,
  },
  qrActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  refreshButton: {
    backgroundColor: Brand.navy,
  },
  closeButton: {
    backgroundColor: Brand.danger,
  },
  actionButtonText: {
    color: '#fff',
    fontFamily: Type.semiBold,
  },
  closedCard: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 16,
    marginBottom: 20,
  },
  closedText: {
    fontFamily: Type.bold,
    color: Brand.text,
  },
  closedSub: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: Type.bold,
    color: Brand.text,
    marginBottom: 10,
  },
  studentRow: {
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
  statusText: {
    fontFamily: Type.bold,
    fontSize: 13,
  },
  hint: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
