import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, Radii, Type } from '@/constants/brand';

/**
 * Web-style <select>: a bordered field with a chevron that opens an option list.
 * Pass `allLabel` to include a null "All ..." option at the top (for filters).
 */
export function SelectDropdown({
  label,
  options,
  selected,
  onSelect,
  allLabel,
  placeholder = 'Select…',
}: {
  label?: string;
  options: string[];
  selected: string | null;
  onSelect: (value: string | null) => void;
  allLabel?: string;
  placeholder?: string;
}) {
  const [isOpen, setOpen] = useState(false);

  const items: { value: string | null; text: string }[] = [
    ...(allLabel ? [{ value: null, text: allLabel }] : []),
    ...options.map((o) => ({ value: o as string | null, text: o })),
  ];

  const displayText = selected ?? allLabel ?? placeholder;

  return (
    <View style={styles.group}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable style={styles.field} onPress={() => setOpen(true)}>
        <Text style={[styles.fieldText, !selected && !allLabel && { color: Brand.textMuted }]}>
          {displayText}
        </Text>
        <Ionicons name="chevron-down" size={16} color={Brand.textMuted} />
      </Pressable>

      <Modal visible={isOpen} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            {label ? <Text style={styles.sheetTitle}>{label}</Text> : null}
            <FlatList
              data={items}
              keyExtractor={(item) => item.text}
              renderItem={({ item }) => {
                const isSelected = item.value === selected || (item.value === null && selected === null && !!allLabel);
                return (
                  <Pressable
                    style={[styles.option, isSelected && styles.optionSelected]}
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}>
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {item.text}
                    </Text>
                    {isSelected ? <Ionicons name="checkmark" size={18} color={Brand.teal} /> : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: 12,
  },
  label: {
    fontFamily: Type.semiBold,
    fontSize: 13,
    color: Brand.textMuted,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radii.sm + 2,
    backgroundColor: Brand.card,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  fieldText: {
    fontFamily: Type.regular,
    fontSize: 14.5,
    color: Brand.text,
    flexShrink: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 32,
  },
  sheet: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    paddingVertical: 8,
    maxHeight: 420,
  },
  sheetTitle: {
    fontFamily: Type.bold,
    fontSize: 14,
    color: Brand.textMuted,
    paddingHorizontal: 16,
    paddingVertical: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  optionSelected: {
    backgroundColor: 'rgba(21, 152, 150, 0.08)',
  },
  optionText: {
    fontFamily: Type.regular,
    fontSize: 15,
    color: Brand.text,
  },
  optionTextSelected: {
    fontFamily: Type.semiBold,
    color: Brand.teal,
  },
});
