import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
  Animated,
  Dimensions,
} from 'react-native';
import { router, Href } from 'expo-router';
import { register } from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import LoginProgressBar from '@/components/ui/LoginProgressBar';
import { AppImages } from '@/constants/images';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function RegisterScreen() {
  const { setUser } = useAuth();
  const [form, setForm] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    password: '',
    confirm_password: '',
    address: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const slideAnim = useRef(new Animated.Value(80)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const updateField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleRegister = async () => {
    if (!form.first_name.trim() || !form.last_name.trim() || !form.email.trim() || !form.password.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all required fields (*).');
      return;
    }
    if (form.password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm_password) {
      Alert.alert('Password Mismatch', 'Passwords do not match. Please check again.');
      return;
    }

    setIsLoading(true);
    try {
      setProgress(1);
      setProgressLabel('Validating your information...');
      await delay(400);

      setProgress(2);
      setProgressLabel('Creating your account...');
      const result = await register({
        first_name: form.first_name.trim(),
        middle_name: form.middle_name.trim() || undefined,
        last_name: form.last_name.trim(),
        phone_number: form.phone_number.trim() || undefined,
        email: form.email.trim(),
        password: form.password,
        address: form.address.trim() || undefined,
      });

      setProgress(3);
      setProgressLabel('Setting up your profile...');
      await delay(350);

      setProgress(4);
      setProgressLabel('Account created! Welcome!');
      setUser(result.user);
      await delay(500);

      router.replace('/(tabs)' as Href);
    } catch (err: any) {
      setProgress(0);
      setProgressLabel('');
      Alert.alert('Registration Failed', err.message || 'Could not create account. Try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const fieldStyle = (key: string) => [
    styles.input,
    focusedField === key && styles.inputFocused,
  ];

  const iconBoxStyle = (key: string) => [
    styles.iconBox,
    focusedField === key && styles.iconBoxActive,
  ];

  const FieldRow = ({
    icon, fieldKey, placeholder, keyboardType, secureEntry, multiline, value, onChangeEnd,
  }: {
    icon: string; fieldKey: string; placeholder: string;
    keyboardType?: any; secureEntry?: boolean; multiline?: boolean;
    value: string; onChangeEnd?: () => void;
  }) => (
    <View style={[styles.fieldWrap, multiline && styles.fieldWrapMulti]}>
      <View style={iconBoxStyle(fieldKey)}>
        <Text style={styles.fieldIcon}>{icon}</Text>
      </View>
      <TextInput
        style={[fieldStyle(fieldKey), multiline && styles.multilineInput]}
        placeholder={placeholder}
        placeholderTextColor="#bbb"
        keyboardType={keyboardType}
        secureTextEntry={secureEntry}
        autoCapitalize={fieldKey === 'email' ? 'none' : 'words'}
        autoCorrect={false}
        multiline={multiline}
        numberOfLines={multiline ? 2 : 1}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
        onChangeText={(v) => updateField(fieldKey, v)}
        onFocus={() => setFocusedField(fieldKey)}
        onBlur={() => { setFocusedField(null); onChangeEnd?.(); }}
        editable={!isLoading}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Hero */}
      <View style={styles.hero}>
        <Image source={AppImages.ambulance3} style={styles.heroBg} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroContent}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoPlus}>✚</Text>
          </View>
          <Text style={styles.appTitle}>Create Account</Text>
          <Text style={styles.appTagline}>Join RapidRescue · Cabadbaran City</Text>
        </View>
      </View>

      {/* Bottom sheet */}
      <KeyboardAvoidingView
        style={styles.sheetWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: slideAnim }], opacity: fadeAnim }]}
        >
          <ScrollView
            contentContainerStyle={styles.sheetContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Register</Text>
            <Text style={styles.sheetSub}>Fill in your details to get started</Text>

            {/* Progress bar */}
            <LoginProgressBar progress={progress} label={progressLabel} visible={isLoading} />

            {/* Name row */}
            <View style={styles.nameRow}>
              <View style={[styles.fieldWrap, styles.halfField]}>
                <View style={iconBoxStyle('first_name')}>
                  <Text style={styles.fieldIcon}>👤</Text>
                </View>
                <TextInput
                  style={fieldStyle('first_name')}
                  placeholder="First name *"
                  placeholderTextColor="#bbb"
                  autoCapitalize="words"
                  value={form.first_name}
                  onChangeText={(v) => updateField('first_name', v)}
                  onFocus={() => setFocusedField('first_name')}
                  onBlur={() => setFocusedField(null)}
                  editable={!isLoading}
                />
              </View>
              <View style={[styles.fieldWrap, styles.halfField]}>
                <View style={iconBoxStyle('last_name')}>
                  <Text style={styles.fieldIcon}>👤</Text>
                </View>
                <TextInput
                  style={fieldStyle('last_name')}
                  placeholder="Last name *"
                  placeholderTextColor="#bbb"
                  autoCapitalize="words"
                  value={form.last_name}
                  onChangeText={(v) => updateField('last_name', v)}
                  onFocus={() => setFocusedField('last_name')}
                  onBlur={() => setFocusedField(null)}
                  editable={!isLoading}
                />
              </View>
            </View>

            <FieldRow icon="✍️" fieldKey="middle_name" placeholder="Middle name (optional)" value={form.middle_name} />
            <FieldRow icon="✉" fieldKey="email" placeholder="Email address *" keyboardType="email-address" value={form.email} />
            <FieldRow icon="📱" fieldKey="phone_number" placeholder="Phone number (optional)" keyboardType="phone-pad" value={form.phone_number} />
            <FieldRow icon="📍" fieldKey="address" placeholder="Your address (optional)" multiline value={form.address} />

            {/* Password */}
            <View style={styles.fieldWrap}>
              <View style={iconBoxStyle('password')}>
                <Text style={styles.fieldIcon}>🔒</Text>
              </View>
              <TextInput
                style={fieldStyle('password')}
                placeholder="Password * (min 6 chars)"
                placeholderTextColor="#bbb"
                secureTextEntry={!showPassword}
                value={form.password}
                onChangeText={(v) => updateField('password', v)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
                disabled={isLoading}
              >
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>

            {/* Confirm password */}
            <View style={styles.fieldWrap}>
              <View style={iconBoxStyle('confirm')}>
                <Text style={styles.fieldIcon}>🔐</Text>
              </View>
              <TextInput
                style={fieldStyle('confirm')}
                placeholder="Confirm password *"
                placeholderTextColor="#bbb"
                secureTextEntry={!showConfirm}
                value={form.confirm_password}
                onChangeText={(v) => updateField('confirm_password', v)}
                onFocus={() => setFocusedField('confirm')}
                onBlur={() => setFocusedField(null)}
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm(!showConfirm)}
                style={styles.eyeBtn}
                disabled={isLoading}
              >
                <Text style={styles.eyeIcon}>{showConfirm ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>

            {/* Create account button */}
            <TouchableOpacity
              style={[styles.createBtn, isLoading && styles.createBtnLoading]}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.88}
            >
              <View style={styles.createBtnInner}>
                {!isLoading && <Text style={styles.createBtnIcon}>🚑</Text>}
                <Text style={styles.createBtnText}>
                  {isLoading ? 'Creating Account...' : 'Create Account'}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Sign in link */}
            <View style={styles.signinRow}>
              <Text style={styles.signinText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/login' as Href)} disabled={isLoading}>
                <Text style={styles.signinLink}>Sign In</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.footerText}>🏥 Powered by Cabadbaran City DRRMO</Text>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#C62828' },

  /* Hero */
  hero: { height: SCREEN_HEIGHT * 0.30, position: 'relative' },
  heroBg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(180,10,10,0.75)' },
  heroContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 16 },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  logoPlus: { fontSize: 28, color: '#E53935', fontWeight: '900', lineHeight: 34 },
  appTitle: { fontSize: 26, fontWeight: '900', color: '#fff', letterSpacing: 1 },
  appTagline: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 5, letterSpacing: 0.5 },

  /* Sheet */
  sheetWrapper: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: SCREEN_HEIGHT * 0.78,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  sheetContent: { paddingHorizontal: 24, paddingBottom: 36, paddingTop: 8 },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e0e0e0',
    alignSelf: 'center',
    marginBottom: 18,
    marginTop: 6,
  },
  sheetTitle: { fontSize: 22, fontWeight: '800', color: '#1a1a1a', marginBottom: 3 },
  sheetSub: { fontSize: 13, color: '#999', marginBottom: 18 },

  /* Name row */
  nameRow: { flexDirection: 'row', gap: 10, marginBottom: 0 },
  halfField: { flex: 1 },

  /* Fields */
  fieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#e8e8e8',
    borderRadius: 13,
    backgroundColor: '#fafafa',
    overflow: 'hidden',
  },
  fieldWrapMulti: { alignItems: 'flex-start' },
  iconBox: {
    width: 44,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRightWidth: 1,
    borderRightColor: '#ebebeb',
  },
  iconBoxActive: {
    backgroundColor: '#ffebee',
    borderRightColor: '#ffcdd2',
  },
  fieldIcon: { fontSize: 15 },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 13,
    fontSize: 14,
    color: '#1a1a1a',
  },
  inputFocused: { color: '#E53935' },
  multilineInput: {
    height: 58,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  eyeBtn: { paddingHorizontal: 12 },
  eyeIcon: { fontSize: 17 },

  /* Create button */
  createBtn: {
    backgroundColor: '#E53935',
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 6,
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  createBtnLoading: { opacity: 0.75 },
  createBtnInner: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  createBtnIcon: { fontSize: 18 },
  createBtnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },

  /* Divider */
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 16, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#efefef' },
  dividerText: { fontSize: 12, color: '#bbb', fontWeight: '600' },

  /* Sign in link */
  signinRow: { flexDirection: 'row', justifyContent: 'center' },
  signinText: { color: '#999', fontSize: 14 },
  signinLink: { color: '#E53935', fontSize: 14, fontWeight: '800' },

  footerText: { textAlign: 'center', fontSize: 11, color: '#ccc', marginTop: 16 },
});
