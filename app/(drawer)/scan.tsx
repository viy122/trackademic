import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Radii, Type } from '@/constants/brand';
import { api, ApiError } from '@/lib/api';

type CheckinResult = { courseName: string; date: string } | null;

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [manualCode, setManualCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<CheckinResult>(null);
  // Guards against the camera firing multiple scan events for the same QR.
  const scanLock = useRef(false);

  const checkin = async (token: string) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const data = await api.post('/api/attendance/checkin', { token });
      setSuccess({ courseName: data.courseName, date: data.date });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Check-in failed. Please try again.');
      scanLock.current = false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const onBarcodeScanned = ({ data }: { data: string }) => {
    if (scanLock.current || success) return;
    scanLock.current = true;
    checkin(data);
  };

  const onManualSubmit = () => {
    if (!manualCode.trim()) {
      setError('Enter the attendance code shown under the QR.');
      return;
    }
    checkin(manualCode.trim());
  };

  const supportsCamera = Platform.OS !== 'web';

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle}>Attendance Check-in</Text>

        {success ? (
          <View style={styles.successCard}>
            <Ionicons name="checkmark-circle" size={56} color={Brand.success} />
            <Text style={styles.successTitle}>You’re checked in!</Text>
            <Text style={styles.successMeta}>
              {success.courseName} · {new Date(success.date).toLocaleDateString()}
            </Text>
            <Pressable
              style={styles.againButton}
              onPress={() => {
                setSuccess(null);
                setManualCode('');
                scanLock.current = false;
              }}>
              <Text style={styles.againButtonText}>Check in to another class</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {supportsCamera ? (
              !permission ? (
                <ActivityIndicator color={Brand.teal} style={{ marginVertical: 24 }} />
              ) : !permission.granted ? (
                <View style={styles.permissionCard}>
                  <Ionicons name="camera-outline" size={40} color={Brand.navy} />
                  <Text style={styles.permissionText}>
                    Camera access is needed to scan your instructor’s QR code.
                  </Text>
                  <Pressable style={styles.permissionButton} onPress={requestPermission}>
                    <Text style={styles.permissionButtonText}>Allow Camera</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.cameraWrap}>
                  <CameraView
                    style={styles.camera}
                    barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                    onBarcodeScanned={onBarcodeScanned}
                  />
                  <Text style={styles.cameraHint}>Point your camera at the QR code</Text>
                </View>
              )
            ) : (
              <View style={styles.permissionCard}>
                <Ionicons name="desktop-outline" size={40} color={Brand.navy} />
                <Text style={styles.permissionText}>
                  Camera scanning is available on the mobile app. Use the manual code below instead.
                </Text>
              </View>
            )}

            <Text style={styles.orLabel}>— or enter the code manually —</Text>
            <TextInput
              style={styles.codeInput}
              placeholder="e.g. A1B2C3"
              placeholderTextColor={Brand.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              value={manualCode}
              onChangeText={setManualCode}
            />
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <Pressable style={styles.submitButton} onPress={onManualSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>Check In</Text>
              )}
            </Pressable>
          </>
        )}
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
  pageTitle: {
    fontSize: 20,
    fontFamily: Type.bold,
    color: Brand.text,
    marginBottom: 16,
  },
  cameraWrap: {
    alignItems: 'center',
  },
  camera: {
    width: '100%',
    height: 320,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  cameraHint: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    fontSize: 13,
    marginTop: 10,
  },
  permissionCard: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  permissionText: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  permissionButton: {
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  permissionButtonText: {
    color: '#fff',
    fontFamily: Type.bold,
  },
  orLabel: {
    fontFamily: Type.regular,
    textAlign: 'center',
    color: Brand.textMuted,
    fontSize: 13,
    marginVertical: 16,
  },
  codeInput: {
    fontFamily: Type.regular,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radii.sm + 2,
    backgroundColor: Brand.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    letterSpacing: 3,
    textAlign: 'center',
    color: Brand.text,
    marginBottom: 12,
  },
  errorText: {
    fontFamily: Type.regular,
    color: Brand.danger,
    marginBottom: 10,
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontFamily: Type.bold,
    letterSpacing: 1,
  },
  successCard: {
    backgroundColor: Brand.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  successTitle: {
    fontSize: 19,
    fontFamily: Type.bold,
    color: Brand.text,
  },
  successMeta: {
    fontFamily: Type.regular,
    color: Brand.textMuted,
  },
  againButton: {
    marginTop: 14,
    borderWidth: 1.5,
    borderColor: Brand.teal,
    borderRadius: Radii.sm + 2,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  againButtonText: {
    color: Brand.teal,
    fontFamily: Type.bold,
  },
});
