import { Ionicons } from '@expo/vector-icons';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { Drawer } from 'expo-router/drawer';
import { usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Brand, Type } from '@/constants/brand';
import { useAuth } from '@/contexts/auth-context';

function TeacherDrawerContent(props: any) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const isClassesActive = pathname === '/' || pathname.startsWith('/classes');

  return (
    <SafeAreaView style={styles.drawerContainer} edges={['top', 'bottom']}>
      <View style={styles.drawerHeader}>
        <Text style={styles.drawerHeaderTitle}>Navigation</Text>
        {user ? (
          <View style={styles.drawerProfile}>
            <Avatar firstName={user.firstName} lastName={user.lastName} avatarUrl={user.avatarUrl} size={40} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.drawerHeaderSubtitle}>
                {user.firstName} {user.lastName}
              </Text>
              <Text style={styles.drawerHeaderRole}>Teacher</Text>
            </View>
          </View>
        ) : null}
      </View>

      <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: 8, paddingStart: 0, paddingEnd: 0 }}>
        <Pressable
          style={[styles.navItem, isClassesActive && styles.navItemActive]}
          onPress={() => props.navigation.navigate('classes')}>
          {isClassesActive ? <View style={styles.activeBar} /> : null}
          <Ionicons name="list" size={20} color={Brand.card} style={{ marginLeft: isClassesActive ? 12 : 16 }} />
          <Text style={styles.navLabel}>My Classes</Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color="rgba(255,255,255,0.4)"
            style={{ marginLeft: 'auto', marginRight: 16 }}
          />
        </Pressable>
      </DrawerContentScrollView>

      <Pressable style={styles.logoutButton} onPress={logout}>
        <Ionicons name="log-out-outline" size={20} color={Brand.card} />
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </SafeAreaView>
  );
}

export default function TeacherDrawerLayout() {
  return (
    <Drawer
      drawerContent={(props) => <TeacherDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: { backgroundColor: Brand.navy, width: 270 },
      }}>
      <Drawer.Screen name="classes" options={{ title: 'My Classes' }} />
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
