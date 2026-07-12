import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Brand, Type } from '@/constants/brand';

type TabLayout = { x: number; width: number };

export function AnimatedTabs<K extends string>({
  tabs,
  activeKey,
  onChange,
}: {
  tabs: { key: K; label: string }[];
  activeKey: K;
  onChange: (key: K) => void;
}) {
  const [layouts, setLayouts] = useState<Record<string, TabLayout>>({});
  const underlineX = useSharedValue(0);
  const underlineWidth = useSharedValue(0);

  const moveUnderline = (layout: TabLayout) => {
    underlineX.value = withTiming(layout.x + 10, { duration: 200 });
    underlineWidth.value = withTiming(layout.width - 20, { duration: 200 });
  };

  const underlineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: underlineX.value }],
    width: underlineWidth.value,
  }));

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={{ flexDirection: 'row' }}>
            {tabs.map((tab) => (
              <Pressable
                key={tab.key}
                style={styles.tabButton}
                onLayout={(e) => {
                  const layout = { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width };
                  setLayouts((prev) => ({ ...prev, [tab.key]: layout }));
                  if (tab.key === activeKey && underlineWidth.value === 0) {
                    underlineX.value = layout.x + 10;
                    underlineWidth.value = layout.width - 20;
                  }
                }}
                onPress={() => {
                  onChange(tab.key);
                  const layout = layouts[tab.key];
                  if (layout) moveUnderline(layout);
                }}>
                <Text style={[styles.tabLabel, activeKey === tab.key && styles.tabLabelActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <Animated.View style={[styles.underline, underlineStyle]} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
    marginBottom: 16,
  },
  tabButton: {
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  tabLabel: {
    fontFamily: Type.semiBold,
    fontSize: 13,
    color: Brand.textMuted,
  },
  tabLabelActive: {
    color: Brand.navy,
  },
  underline: {
    height: 2.5,
    borderRadius: 2,
    backgroundColor: Brand.teal,
  },
});
