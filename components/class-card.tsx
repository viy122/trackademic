import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/pressable-scale';
import { Brand, Radii, Type } from '@/constants/brand';
import type { ClassSummary } from '@/lib/types';

export function ClassCard({ classItem }: { classItem: ClassSummary }) {
  const isArchived = classItem.status === 'archived';

  return (
    <View style={styles.card}>
      <View style={[styles.header, isArchived && styles.headerArchived]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.courseTitle}>{classItem.sectionLabel}</Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoLabel}>Course Name: </Text>
            {classItem.courseName}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoLabel}>Instructor: </Text>
            {classItem.instructor.firstName} {classItem.instructor.lastName}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoLabel}>S.Y / Semester: </Text>
            {classItem.schoolYear} | {classItem.semester}
          </Text>
          <View style={[styles.statusPill, isArchived ? styles.pillArchived : styles.pillActive]}>
            <Text style={styles.statusPillText}>{isArchived ? 'Archived' : 'Active'}</Text>
          </View>
        </View>
        <Avatar
          firstName={classItem.instructor.firstName}
          lastName={classItem.instructor.lastName}
          avatarUrl={classItem.instructor.avatarUrl}
          size={44}
        />
      </View>

      <View style={styles.body}>
        <Text style={styles.scheduleLabel}>Schedule:</Text>
        {classItem.schedule.map((s, idx) => (
          <Text key={idx} style={styles.scheduleLine}>
            {s.day}: {s.start} - {s.end}
          </Text>
        ))}

        <PressableScale
          style={styles.viewButton}
          onPress={() =>
            router.push({ pathname: '/classes/[id]', params: { id: String(classItem.id) } })
          }>
          <Text style={styles.viewButtonText}>View Class</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  header: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Brand.navy,
    padding: 14,
  },
  headerArchived: {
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
  statusPill: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginTop: 6,
  },
  pillActive: {
    backgroundColor: 'rgba(21, 152, 150, 0.35)',
  },
  pillArchived: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  statusPillText: {
    fontFamily: Type.semiBold,
    color: Brand.card,
    fontSize: 11.5,
  },
  body: {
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
  viewButton: {
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingVertical: 8,
    alignItems: 'center',
  },
  viewButtonText: {
    fontFamily: Type.bold,
    color: Brand.teal,
  },
});
