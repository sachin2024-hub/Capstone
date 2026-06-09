import React, { useState, useRef, useEffect, useCallback, memo } from 'react';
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
  NativeSyntheticEvent,
  TextInputFocusEventData,
} from 'react-native';
import { router, Href } from 'expo-router';
import { register } from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import LoginProgressBar from '@/components/ui/LoginProgressBar';
import { AppImages } from '@/constants/images';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

type FieldRowProps = {
  icon: string;
  fieldKey: string;
  placeholder: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  secureEntry?: boolean;
  multiline?: boolean;
  maxLength?: number;
  value: string;
  isFocused: boolean;
  isLoading: boolean;
  error?: string;
  scrollRef?: React.RefObject<ScrollView | null>;
  scrollY?: number;
  onChange: (key: string, value: string) => void;
  onFocus: (key: string) => void;
  onBlur: () => void;
};

const FieldRow = memo(function FieldRow({
  icon, fieldKey, placeholder, keyboardType, secureEntry, multiline, maxLength,
  value, isFocused, isLoading, error, scrollRef, scrollY, onChange, onFocus, onBlur,
}: FieldRowProps) {
  const hasError = !!error;

  const handleFocusScroll = useCallback((_e: NativeSyntheticEvent<TextInputFocusEventData>) => {
    onFocus(fieldKey);
    if (scrollRef?.current && scrollY !== undefined) {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: scrollY, animated: true });
      }, 150);
    }
  }, [fieldKey, onFocus, scrollRef, scrollY]);

  return (
    <View>
      <View style={[
        styles.fieldWrap,
        multiline && styles.fieldWrapMulti,
        hasError && styles.fieldWrapError,
        isFocused && !hasError && styles.fieldWrapFocused,
      ]}>
        <View style={[styles.iconBox, isFocused && styles.iconBoxActive, hasError && styles.iconBoxError]}>
          <Text style={styles.fieldIcon}>{icon}</Text>
        </View>
        <TextInput
          style={[styles.input, isFocused && styles.inputFocused, multiline && styles.multilineInput]}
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
          maxLength={maxLength}
          onChangeText={(v) => onChange(fieldKey, v)}
          onFocus={handleFocusScroll}
          onBlur={onBlur}
          editable={!isLoading}
          blurOnSubmit={!multiline}
        />
      </View>
      {hasError && <Text style={styles.fieldError}>⚠ {error}</Text>}
    </View>
  );
});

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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState('');

  const slideAnim = useRef(new Animated.Value(80)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const updateField = useCallback((key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
    setGlobalError('');
  }, []);

  const handleFocus = useCallback((key: string) => setFocusedField(key), []);
  const handleBlur = useCallback(() => setFocusedField(null), []);

  const handleRegister = async () => {
    const newErrors: Record<string, string> = {};

    if (!form.first_name.trim()) newErrors.first_name = 'First name is required.';
    if (!form.last_name.trim()) newErrors.last_name = 'Last name is required.';
    if (!form.email.trim()) {
      newErrors.email = 'Email is required.';
    } else if (!/\S+@\S+\.\S+/.test(form.email.trim())) {
      newErrors.email = 'Enter a valid email address.';
    }
    const phone = form.phone_number.trim();
    if (!phone) {
      newErrors.phone_number = 'Phone number is required.';
    } else if (!/^\d{11}$/.test(phone)) {
      newErrors.phone_number = 'Phone number must be exactly 11 digits.';
    }
    if (!form.address.trim()) {
      newErrors.address = 'Address is required.';
    } else if (form.address.trim().length < 5) {
      newErrors.address = 'Please enter your complete address.';
    }
    if (!form.password.trim()) {
      newErrors.password = 'Password is required.';
    } else if (form.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }
    if (!form.confirm_password.trim()) {
      newErrors.confirm = 'Please confirm your password.';
    } else if (form.password !== form.confirm_password) {
      newErrors.confirm = 'Passwords do not match.';
    }

    setErrors(newErrors);
    setGlobalError('');
    if (Object.keys(newErrors).length > 0) return;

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
        phone_number: form.phone_number.trim(),
        email: form.email.trim(),
        password: form.password,
        address: form.address.trim(),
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
      setGlobalError(err.message || 'Could not create account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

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
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 30}
      >
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: slideAnim }], opacity: fadeAnim }]}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.sheetContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode="none"
            nestedScrollEnabled
          >
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Register</Text>
            <Text style={styles.sheetSub}>Fill in your details to get started</Text>

            {/* Global error */}
            {globalError !== '' && (
              <View style={styles.globalError}>
                <Text style={styles.globalErrorText}>❌ {globalError}</Text>
              </View>
            )}

            {/* Progress bar */}
            <LoginProgressBar progress={progress} label={progressLabel} visible={isLoading} />

            {/* Name row */}
            <View style={styles.nameRow}>
              <View style={{ flex: 1 }}>
                <View style={[styles.fieldWrap, errors.first_name ? styles.fieldWrapError : null]}>
                  <View style={[styles.iconBox, focusedField === 'first_name' && styles.iconBoxActive]}>
                    <Text style={styles.fieldIcon}>👤</Text>
                  </View>
                  <TextInput
                    style={[styles.input, focusedField === 'first_name' && styles.inputFocused]}
                    placeholder="First name *"
                    placeholderTextColor="#bbb"
                    autoCapitalize="words"
                    value={form.first_name}
                    onChangeText={(v) => updateField('first_name', v)}
                    onFocus={() => { handleFocus('first_name'); setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 150); }}
                    onBlur={handleBlur}
                    editable={!isLoading}
                    blurOnSubmit={false}
                  />
                </View>
                {errors.first_name ? <Text style={styles.fieldError}>⚠ {errors.first_name}</Text> : null}
              </View>
              <View style={{ flex: 1 }}>
                <View style={[styles.fieldWrap, errors.last_name ? styles.fieldWrapError : null]}>
                  <View style={[styles.iconBox, focusedField === 'last_name' && styles.iconBoxActive]}>
                    <Text style={styles.fieldIcon}>👤</Text>
                  </View>
                  <TextInput
                    style={[styles.input, focusedField === 'last_name' && styles.inputFocused]}
                    placeholder="Last name *"
                    placeholderTextColor="#bbb"
                    autoCapitalize="words"
                    value={form.last_name}
                    onChangeText={(v) => updateField('last_name', v)}
                    onFocus={() => { handleFocus('last_name'); setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 150); }}
                    onBlur={handleBlur}
                    editable={!isLoading}
                    blurOnSubmit={false}
                  />
                </View>
                {errors.last_name ? <Text style={styles.fieldError}>⚠ {errors.last_name}</Text> : null}
              </View>
            </View>

            <FieldRow icon="✍️" fieldKey="middle_name" placeholder="Middle name (optional)" value={form.middle_name} isFocused={focusedField === 'middle_name'} isLoading={isLoading} scrollRef={scrollRef} scrollY={80} onChange={updateField} onFocus={handleFocus} onBlur={handleBlur} />
            <FieldRow icon="✉" fieldKey="email" placeholder="Email address *" keyboardType="email-address" value={form.email} isFocused={focusedField === 'email'} isLoading={isLoading} error={errors.email} scrollRef={scrollRef} scrollY={140} onChange={updateField} onFocus={handleFocus} onBlur={handleBlur} />
            <FieldRow icon="📱" fieldKey="phone_number" placeholder="Phone number * (11 digits)" keyboardType="phone-pad" maxLength={11} value={form.phone_number} isFocused={focusedField === 'phone_number'} isLoading={isLoading} error={errors.phone_number} scrollRef={scrollRef} scrollY={200} onChange={updateField} onFocus={handleFocus} onBlur={handleBlur} />
            <FieldRow icon="📍" fieldKey="address" placeholder="Your address *" multiline value={form.address} isFocused={focusedField === 'address'} isLoading={isLoading} error={errors.address} scrollRef={scrollRef} scrollY={260} onChange={updateField} onFocus={handleFocus} onBlur={handleBlur} />

            {/* Password */}
            <View>
              <View style={[styles.fieldWrap, errors.password ? styles.fieldWrapError : null]}>
                <View style={[styles.iconBox, focusedField === 'password' && styles.iconBoxActive]}>
                  <Text style={styles.fieldIcon}>🔒</Text>
                </View>
                <TextInput
                  style={[styles.input, focusedField === 'password' && styles.inputFocused]}
                  placeholder="Password * (min 6 chars)"
                  placeholderTextColor="#bbb"
                  secureTextEntry={!showPassword}
                  value={form.password}
                  onChangeText={(v) => updateField('password', v)}
                  onFocus={() => {
                    handleFocus('password');
                    setTimeout(() => scrollRef.current?.scrollTo({ y: 340, animated: true }), 150);
                  }}
                  onBlur={handleBlur}
                  editable={!isLoading}
                  blurOnSubmit={false}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn} disabled={isLoading}>
                  <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
              {errors.password ? <Text style={styles.fieldError}>⚠ {errors.password}</Text> : null}
            </View>

            {/* Confirm password */}
            <View>
              <View style={[styles.fieldWrap, errors.confirm ? styles.fieldWrapError : null]}>
                <View style={[styles.iconBox, focusedField === 'confirm' && styles.iconBoxActive]}>
                  <Text style={styles.fieldIcon}>🔐</Text>
                </View>
                <TextInput
                  style={[styles.input, focusedField === 'confirm' && styles.inputFocused]}
                  placeholder="Confirm password *"
                  placeholderTextColor="#bbb"
                  secureTextEntry={!showConfirm}
                  value={form.confirm_password}
                  onChangeText={(v) => { updateField('confirm_password', v); setErrors((p) => ({ ...p, confirm: '' })); }}
                  onFocus={() => {
                    handleFocus('confirm');
                    setTimeout(() => scrollRef.current?.scrollTo({ y: 420, animated: true }), 150);
                  }}
                  onBlur={handleBlur}
                  editable={!isLoading}
                  blurOnSubmit={false}
                />
                <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeBtn} disabled={isLoading}>
                  <Text style={styles.eyeIcon}>{showConfirm ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
              {errors.confirm ? <Text style={styles.fieldError}>⚠ {errors.confirm}</Text> : null}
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
                <Text style={styles.signinLink}>Log In</Text>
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
    maxHeight: SCREEN_HEIGHT * 0.82,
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

  fieldWrapError: {
    borderColor: '#e53935',
    backgroundColor: '#fff5f5',
  },
  fieldWrapFocused: {
    borderColor: '#1565c0',
  },
  iconBoxError: {
    backgroundColor: '#ffebee',
    borderRightColor: '#ffcdd2',
  },
  fieldError: {
    fontSize: 11.5,
    color: '#e53935',
    fontWeight: '600',
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
  },
  globalError: {
    backgroundColor: '#fff5f5',
    borderWidth: 1.5,
    borderColor: '#ffd6d6',
    borderLeftWidth: 4,
    borderLeftColor: '#e53935',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  globalErrorText: {
    fontSize: 13,
    color: '#c62828',
    fontWeight: '600',
  },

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
