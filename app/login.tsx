import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/pressable-scale';
import { Brand, Radii, Type, cardShadow } from '@/constants/brand';
import { ApiError, useAuth } from '@/contexts/auth-context';

export default function LoginScreen() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'username' | 'password' | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = async () => {
    if (!username || !password) {
      setError('Please enter your username and password.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.logoRow}>
            <Ionicons name="school" size={40} color={Brand.navy} />
            <Text style={styles.logoText}>Trackademic</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Sign In</Text>
            <Text style={styles.subtitle}>Sign in with your regular account</Text>

            <TextInput
              style={[styles.input, focusedField === 'username' && styles.inputFocused]}
              placeholder="Username"
              placeholderTextColor={Brand.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={setUsername}
              onFocus={() => setFocusedField('username')}
              onBlur={() => setFocusedField(null)}
            />
            <View style={[styles.passwordWrap, focusedField === 'password' && styles.inputFocused]}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Password"
                placeholderTextColor={Brand.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />
              <Pressable
                hitSlop={10}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword((v) => !v)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={Brand.textMuted}
                />
              </Pressable>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable hitSlop={8} style={styles.forgotWrap}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </Pressable>

            <PressableScale style={styles.loginButton} onPress={onSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginButtonText}>LOGIN</Text>
              )}
            </PressableScale>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 32,
  },
  logoText: {
    fontFamily: Type.bold,
    fontSize: 28,
    color: Brand.navy,
  },
  card: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg + 4,
    padding: 24,
    ...cardShadow,
  },
  title: {
    fontFamily: Type.bold,
    fontSize: 30,
    color: Brand.navy,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: Type.regular,
    fontSize: 14,
    color: Brand.textMuted,
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Brand.border,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Type.regular,
    fontSize: 16,
    color: Brand.text,
    marginBottom: 14,
  },
  inputFocused: {
    borderColor: Brand.teal,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Brand.border,
    borderRadius: Radii.sm + 2,
    paddingRight: 12,
    marginBottom: 14,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Type.regular,
    fontSize: 16,
    color: Brand.text,
  },
  error: {
    fontFamily: Type.regular,
    color: Brand.danger,
    fontSize: 13,
    marginBottom: 8,
  },
  forgotWrap: {
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  forgotText: {
    fontFamily: Type.semiBold,
    color: Brand.navy,
    fontSize: 14,
  },
  loginButton: {
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingVertical: 14,
    alignItems: 'center',
  },
  loginButtonText: {
    fontFamily: Type.bold,
    color: '#fff',
    fontSize: 16,
    letterSpacing: 1,
  },
});
