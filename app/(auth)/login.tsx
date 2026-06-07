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
import { login } from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import LoginProgressBar from '@/components/ui/LoginProgressBar';
import { AppImages } from '@/constants/images';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function LoginScreen() {
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const slideAnim = useRef(new Animated.Value(60)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Info', 'Please enter your email and password.');
      return;
    }
    setIsLoading(true);
    try {
      setProgress(1);
      setProgressLabel('Connecting to server...');
      await delay(350);

      setProgress(2);
      setProgressLabel('Verifying credentials...');
      const result = await login({ email: email.trim(), password });

      setProgress(3);
      setProgressLabel('Loading your profile...');
      await delay(300);

      setProgress(4);
      setProgressLabel('Welcome back!');
      setUser(result.user);
      await delay(500);

      router.replace('/(tabs)' as Href);
    } catch (err: any) {
      setProgress(0);
      setProgressLabel('');
      Alert.alert('Login Failed', err.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputStyle = (field: string) => [
    styles.input,
    focusedField === field && styles.inputFocused,
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Background hero image */}
      <View style={styles.hero}>
        <Image source={AppImages.ambulance2} style={styles.heroBg} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroContent}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoPlus}>✚</Text>
          </View>
          <Text style={styles.appTitle}>RapidRescue</Text>
          <Text style={styles.appTagline}>Emergency Response · Cabadbaran City</Text>
        </View>
      </View>

      {/* Bottom sheet */}
      <KeyboardAvoidingView
        style={styles.sheetWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: slideAnim }], opacity: fadeAnim },
          ]}
        >
          <ScrollView
            contentContainerStyle={styles.sheetContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>Welcome Back</Text>
            <Text style={styles.sheetSub}>Sign in to your account</Text>

            {/* Progress bar */}
            <LoginProgressBar
              progress={progress}
              label={progressLabel}
              visible={isLoading}
            />

            {/* Email field */}
            <View style={styles.fieldWrap}>
              <View style={[styles.iconBox, focusedField === 'email' && styles.iconBoxActive]}>
                <Text style={styles.fieldIcon}>✉</Text>
              </View>
              <TextInput
                style={inputStyle('email')}
                placeholder="Email address"
                placeholderTextColor="#bbb"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                editable={!isLoading}
              />
            </View>

            {/* Password field */}
            <View style={styles.fieldWrap}>
              <View style={[styles.iconBox, focusedField === 'password' && styles.iconBoxActive]}>
                <Text style={styles.fieldIcon}>🔒</Text>
              </View>
              <TextInput
                style={inputStyle('password')}
                placeholder="Password"
                placeholderTextColor="#bbb"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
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

            {/* Sign in button */}
            <TouchableOpacity
              style={[styles.signinBtn, isLoading && styles.signinBtnLoading]}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.88}
            >
              <View style={styles.signinBtnInner}>
                {!isLoading && <Text style={styles.signinIcon}>🚑</Text>}
                <Text style={styles.signinBtnText}>
                  {isLoading ? 'Signing In...' : 'Sign In'}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Register link */}
            <View style={styles.registerRow}>
              <Text style={styles.registerText}>Don't have an account? </Text>
              <TouchableOpacity
                onPress={() => router.push('/(auth)/register' as Href)}
                disabled={isLoading}
              >
                <Text style={styles.registerLink}>Register Now</Text>
              </TouchableOpacity>
            </View>

            {/* Bottom image strip */}
            <View style={styles.imgStrip}>
              <Image source={AppImages.ambulance1} style={styles.stripImg} resizeMode="cover" />
              <Image source={AppImages.firstAid} style={styles.stripImg} resizeMode="cover" />
              <Image source={AppImages.ambulance3} style={styles.stripImg} resizeMode="cover" />
              <Image source={AppImages.firstAid1} style={styles.stripImg} resizeMode="cover" />
            </View>

            <Text style={styles.footerText}>
              🏥 Powered by Cabadbaran City DRRMO
            </Text>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#C62828',
  },

  /* Hero */
  hero: {
    height: SCREEN_HEIGHT * 0.38,
    position: 'relative',
  },
  heroBg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(180,10,10,0.72)',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 16,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  logoPlus: {
    fontSize: 32,
    color: '#E53935',
    fontWeight: '900',
    lineHeight: 38,
  },
  appTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1.5,
  },
  appTagline: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 6,
    letterSpacing: 0.5,
  },

  /* Sheet */
  sheetWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: SCREEN_HEIGHT * 0.72,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  sheetContent: {
    paddingHorizontal: 28,
    paddingBottom: 32,
    paddingTop: 8,
  },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e0e0e0',
    alignSelf: 'center',
    marginBottom: 20,
    marginTop: 6,
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  sheetSub: {
    fontSize: 13,
    color: '#999',
    marginBottom: 20,
  },

  /* Fields */
  fieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#e8e8e8',
    borderRadius: 14,
    backgroundColor: '#fafafa',
    overflow: 'hidden',
  },
  iconBox: {
    width: 48,
    height: 52,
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
  fieldIcon: {
    fontSize: 16,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    color: '#1a1a1a',
  },
  inputFocused: {
    color: '#E53935',
  },
  eyeBtn: {
    paddingHorizontal: 14,
  },
  eyeIcon: {
    fontSize: 18,
  },

  /* Sign in button */
  signinBtn: {
    backgroundColor: '#E53935',
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 6,
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  signinBtnLoading: {
    opacity: 0.75,
  },
  signinBtnInner: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  signinIcon: {
    fontSize: 18,
  },
  signinBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  /* Divider */
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#efefef',
  },
  dividerText: {
    fontSize: 12,
    color: '#bbb',
    fontWeight: '600',
  },

  /* Register */
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  registerText: {
    color: '#999',
    fontSize: 14,
  },
  registerLink: {
    color: '#E53935',
    fontSize: 14,
    fontWeight: '800',
  },

  /* Image strip */
  imgStrip: {
    flexDirection: 'row',
    marginTop: 22,
    gap: 8,
    justifyContent: 'center',
  },
  stripImg: {
    flex: 1,
    height: 60,
    borderRadius: 10,
    maxWidth: 80,
  },

  footerText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#ccc',
    marginTop: 16,
  },
});
