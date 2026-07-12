import { Stack } from 'expo-router';

import { BackButton } from '@/components/back-button';
import { DrawerMenuButton } from '@/components/drawer-menu-button';
import { BrandTitle } from '@/components/brand-title';
import { Brand, Type } from '@/constants/brand';

export default function TeacherClassesLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Brand.card },
        headerTintColor: Brand.navy,
        headerTitleStyle: { fontFamily: Type.bold },
      }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'My Classes',
          headerTitle: () => <BrandTitle />,
          headerTitleAlign: 'center',
          headerLeft: () => <DrawerMenuButton />,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{ title: 'Class Details', headerLeft: () => <BackButton /> }}
      />
      <Stack.Screen
        name="session/[sessionId]"
        options={{ title: 'Attendance Session', headerLeft: () => <BackButton /> }}
      />
      <Stack.Screen
        name="classwork/[classworkId]"
        options={{ title: 'Enter Grades', headerLeft: () => <BackButton /> }}
      />
    </Stack>
  );
}
