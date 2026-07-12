import { Ionicons } from '@expo/vector-icons';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { Drawer } from 'expo-router/drawer';
import { usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { BrandTitle } from '@/components/brand-title';
import { DrawerMenuButton } from '@/components/drawer-menu-button';
import { Brand, Type } from '@/constants/brand';
import { useAuth } from '@/contexts/auth-context';

function DrawerNavItem({
  label,
  icon,
  isActive,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  isActive: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.navItem, isActive && styles.navItemActive]} onPress={onPress}>
      {isActive ? <View style={styles.activeBar} /> : null}
      <Ionicons name={icon} size={20} color={Brand.card} style={{ marginLeft: isActive ? 12 : 16 }} />
      <Text style={styles.navLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.4)" style={{ marginLeft: 'auto', marginRight: 16 }} />
    </Pressable>
  );
}

function CustomDrawerContent(props: any) {
  const { student, logout } = useAuth();
  const pathname = usePathname();

  return (
    <SafeAreaView style={styles.drawerContainer} edges={['top', 'bottom']}>
      <View style={styles.drawerHeader}>
        <Text style={styles.drawerHeaderTitle}>Navigation</Text>
        {student ? (
          <View style={styles.drawerProfile}>
            <Avatar firstName={student.firstName} lastName={student.lastName} avatarUrl={student.avatarUrl} size={40} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.drawerHeaderSubtitle}>
                {student.firstName} {student.lastName}
              </Text>
              <Text style={styles.drawerHeaderRole}>Student</Text>
            </View>
          </View>
        ) : null}
      </View>

      <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: 8, paddingStart: 0, paddingEnd: 0 }}>
        <DrawerNavItem
          label="Home"
          icon="home"
          isActive={pathname === '/'}
          onPress={() => props.navigation.navigate('index')}
        />
        <DrawerNavItem
          label="Class"
          icon="list"
          isActive={pathname.startsWith('/classes')}
          onPress={() => props.navigation.navigate('classes')}
        />
        <DrawerNavItem
          label="My Performance"
          icon="stats-chart"
          isActive={pathname.startsWith('/performance')}
          onPress={() => props.navigation.navigate('performance')}
        />
        <DrawerNavItem
          label="Scan QR"
          icon="qr-code"
          isActive={pathname.startsWith('/scan')}
          onPress={() => props.navigation.navigate('scan')}
        />
      </DrawerContentScrollView>

      <Pressable style={styles.logoutButton} onPress={logout}>
        <Ionicons name="log-out-outline" size={20} color={Brand.card} />
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </SafeAreaView>
  );
}

export default function DrawerLayout() {
  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: Brand.card },
        headerTintColor: Brand.navy,
        headerTitleStyle: { fontFamily: Type.bold },
        headerLeft: () => <DrawerMenuButton />,
        drawerActiveTintColor: Brand.card,
        drawerStyle: { backgroundColor: Brand.navy, width: 270 },
      }}>
      <Drawer.Screen
        name="index"
        options={{ title: 'Home', headerTitle: () => <BrandTitle />, headerTitleAlign: 'center' }}
      />
      <Drawer.Screen name="classes" options={{ title: 'Class', headerShown: false }} />
      <Drawer.Screen name="performance" options={{ title: 'My Performance' }} />
      <Drawer.Screen name="scan" options={{ title: 'Scan QR' }} />
      <Drawer.Screen name="notifications" options={{ title: 'Notifications' }} />
    </Drawer>
  );
}

const styles = StyleSheet.create({
  drawerContainer: {
    flex: 1,
    backgroundColor: Brand.navy,
  },
  drawerHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.15)',
  },
  drawerHeaderTitle: {
    fontFamily: Type.regular,
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  drawerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  drawerHeaderSubtitle: {
    fontFamily: Type.bold,
    color: Brand.card,
    fontSize: 16,
  },
  drawerHeaderRole: {
    fontFamily: Type.regular,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    marginBottom: 2,
  },
  navItemActive: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: Brand.accent,
  },
  navLabel: {
    fontFamily: Type.semiBold,
    color: Brand.card,
    fontSize: 14.5,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  logoutText: {
    fontFamily: Type.semiBold,
    color: Brand.card,
    fontSize: 15,
  },
});
