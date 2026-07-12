export const Brand = {
  navy: '#2C3A5C',
  navyDark: '#1F2A45',
  teal: '#159896',
  tealDark: '#0E7472',
  background: '#F1F3F6',
  card: '#FFFFFF',
  border: '#E3E6EC',
  text: '#1F2937',
  textMuted: '#6B7280',
  danger: '#DC2626',
  success: '#15803D',
  warning: '#B45309',
  /** Web sidebar's active-item accent bar */
  accent: '#F08080',
  /** Skeleton pulse base */
  skeleton: '#E5E8EE',
};

export const Type = {
  regular: 'OpenSans_400Regular',
  semiBold: 'OpenSans_600SemiBold',
  bold: 'OpenSans_700Bold',
};

export const Radii = {
  sm: 6,
  md: 10,
  lg: 12,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const cardShadow = {
  shadowColor: '#0F172A',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
} as const;
