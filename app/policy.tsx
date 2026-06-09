import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { router, Href, useLocalSearchParams } from 'expo-router';
import { acceptPolicy } from '@/utils/policyUtils';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const SECTIONS = [
  {
    icon: '🔒',
    title: 'Data We Collect',
    body:
      'We collect your name, email address, phone number, and location when you submit an emergency help request. This information is used solely to coordinate emergency response.',
  },
  {
    icon: '📡',
    title: 'How We Use Your Data',
    body:
      'Your data is shared only with DRRMO Cabadbaran City responders and staff for the purpose of dispatching emergency assistance. We do not sell, rent, or share your personal data with third parties.',
  },
  {
    icon: '📍',
    title: 'Location Access',
    body:
      'The app may request access to your device location to accurately identify where help is needed. Location data is transmitted only when you send a Help request.',
  },
  {
    icon: '🗄️',
    title: 'Data Retention',
    body:
      'Incident records are retained for administrative and reporting purposes by the DRRMO. You may request deletion of your personal account by contacting the office directly.',
  },
  {
    icon: '👤',
    title: 'Your Rights',
    body:
      'You have the right to access, correct, or request deletion of your personal data. You may contact DRRMO Cabadbaran City for any privacy-related concerns.',
  },
  {
    icon: '📋',
    title: 'Terms of Use',
    body:
      'RapidRescue is a public safety application operated by the DRRMO of Cabadbaran City. It must only be used for genuine emergencies. Misuse, false alerts, or abuse of the system may result in account suspension and legal action.',
  },
  {
    icon: '⚠️',
    title: 'Disclaimer',
    body:
      'While we strive to provide fast emergency response, the DRRMO and its partners are not liable for delays caused by network issues, inaccurate location data, or circumstances beyond their control.',
  },
  {
    icon: '📝',
    title: 'Changes to This Policy',
    body:
      'This Privacy Policy may be updated periodically. Continued use of the application after changes are posted constitutes acceptance of the revised policy.',
  },
];

export default function PolicyScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const isViewOnly = from === 'settings';

  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(isViewOnly);
  const [isAccepting, setIsAccepting] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const isAtBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 40;
    if (isAtBottom && !hasScrolledToBottom) setHasScrolledToBottom(true);
  };

  const handleAccept = async () => {
    setIsAccepting(true);
    await acceptPolicy();
    router.replace('/(auth)/login' as Href);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
        {isViewOnly && (
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
        )}
        <View style={styles.logoBadge}>
          <Text style={styles.logoPlus}>✚</Text>
        </View>
        <Text style={styles.headerTitle}>Privacy Policy &{'\n'}Terms of Use</Text>
        <Text style={styles.headerSub}>RapidRescue · Cabadbaran City DRRMO</Text>
      </Animated.View>

      {/* Notice */}
      {!isViewOnly && (
        <View style={styles.noticeBar}>
          <Text style={styles.noticeText}>
            📖 Please read and scroll to the bottom to continue
          </Text>
        </View>
      )}

      {/* Policy content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={true}
      >
        <Text style={styles.introText}>
          By using RapidRescue, you agree to the following terms and acknowledge our
          privacy practices. This app is operated by the{' '}
          <Text style={styles.bold}>
            Disaster Risk Reduction and Management Office (DRRMO) of Cabadbaran City,
            Agusan del Norte
          </Text>
          .
        </Text>

        {SECTIONS.map((sec, i) => (
          <View key={i} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionIcon}>{sec.icon}</Text>
              <Text style={styles.sectionTitle}>{sec.title}</Text>
            </View>
            <Text style={styles.sectionBody}>{sec.body}</Text>
          </View>
        ))}

        <View style={styles.contactBox}>
          <Text style={styles.contactTitle}>📞 Contact Us</Text>
          <Text style={styles.contactText}>
            DRRMO Cabadbaran City{'\n'}
            Cabadbaran City, Agusan del Norte{'\n'}
            For inquiries, visit the DRRMO office at the city hall compound.
          </Text>
        </View>

        <Text style={styles.effectiveDate}>Effective Date: June 2026</Text>
      </ScrollView>

      {/* Bottom action */}
      <View style={styles.bottomBar}>
        {isViewOnly ? (
          <TouchableOpacity style={styles.agreeBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <Text style={styles.agreeBtnText}>← Back to Settings</Text>
          </TouchableOpacity>
        ) : (
          <>
            {!hasScrolledToBottom && (
              <Text style={styles.scrollHint}>↓ Scroll down to read the full policy</Text>
            )}
            <TouchableOpacity
              style={[styles.agreeBtn, !hasScrolledToBottom && styles.agreeBtnDisabled]}
              onPress={handleAccept}
              disabled={!hasScrolledToBottom || isAccepting}
              activeOpacity={0.85}
            >
              <Text style={styles.agreeBtnText}>
                {isAccepting ? 'Please wait...' : '✓ I Agree & Continue'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.declineHint}>You must agree to use RapidRescue.</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8f8' },

  header: {
    backgroundColor: '#E53935',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 28,
    alignItems: 'center',
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginBottom: 10,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  backBtnText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '700',
  },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  logoPlus: { fontSize: 28, color: '#E53935', fontWeight: '900' },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 6,
  },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },

  noticeBar: {
    backgroundColor: '#fff3e0',
    borderBottomWidth: 1,
    borderBottomColor: '#ffe0b2',
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  noticeText: { fontSize: 12, color: '#e65100', fontWeight: '600' },

  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 16 },

  introText: {
    fontSize: 13.5,
    color: '#444',
    lineHeight: 21,
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#E53935',
  },
  bold: { fontWeight: '700', color: '#1a1a1a' },

  section: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 },
  sectionIcon: { fontSize: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#1a1a1a', flex: 1 },
  sectionBody: { fontSize: 13, color: '#555', lineHeight: 20 },

  contactBox: {
    backgroundColor: '#e8f5e9',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#43a047',
  },
  contactTitle: { fontSize: 14, fontWeight: '800', color: '#2e7d32', marginBottom: 6 },
  contactText: { fontSize: 13, color: '#388e3c', lineHeight: 20 },

  effectiveDate: {
    textAlign: 'center',
    fontSize: 11,
    color: '#bbb',
    marginBottom: 8,
    marginTop: 4,
  },

  bottomBar: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    padding: 16,
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 6,
  },
  scrollHint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#e65100',
    fontWeight: '600',
    marginBottom: 10,
  },
  agreeBtn: {
    backgroundColor: '#E53935',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  agreeBtnDisabled: {
    backgroundColor: '#ccc',
    shadowColor: '#ccc',
  },
  agreeBtnText: { fontSize: 15, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  declineHint: {
    textAlign: 'center',
    fontSize: 11,
    color: '#bbb',
    marginTop: 10,
  },
});
