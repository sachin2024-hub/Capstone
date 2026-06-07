import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Animated,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
  ImageBackground,
  Dimensions,
} from 'react-native';
import { router, Href } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import * as Location from 'expo-location';
import { isWithinCabadbaran, OUTSIDE_CITY_MESSAGE } from '@/constants/cabadbaran';
import { sendSOS } from '@/services/incidentService';
import { AppImages } from '@/constants/images';

const { width: SW } = Dimensions.get('window');

const SERVICES = [
  { label: 'Medical', icon: '🏥', image: AppImages.firstAid, color: '#E53935' },
  { label: 'Ambulance', icon: '🚑', image: AppImages.ambulance2, color: '#D32F2F' },
  { label: 'First Aid', icon: '➕', image: AppImages.firstAid1, color: '#C62828' },
  { label: 'Rescue', icon: '🛟', image: AppImages.ambulance3, color: '#B71C1C' },
];

export default function HomeScreen() {
  const { user, signOut } = useAuth();
  const [isSending, setIsSending] = useState(false);
  const [sosSent, setSosSent] = useState(false);

  const pulseAnim1 = useRef(new Animated.Value(1)).current;
  const pulseAnim2 = useRef(new Animated.Value(1)).current;
  const pulseAnim3 = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const headerFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(headerFade, { toValue: 1, duration: 600, useNativeDriver: true }).start();

    const createPulse = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 2.0, duration: 1400, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 1, duration: 1400, useNativeDriver: true }),
        ])
      );

    const p1 = createPulse(pulseAnim1, 0);
    const p2 = createPulse(pulseAnim2, 500);
    const p3 = createPulse(pulseAnim3, 1000);
    p1.start(); p2.start(); p3.start();

    return () => { p1.stop(); p2.stop(); p3.stop(); };
  }, []);

  const handleSOSPress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.92, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    if (sosSent) return;

    Alert.alert(
      '🚨 Confirm SOS Alert',
      'Sending an SOS will immediately notify emergency responders. Only use this in a real emergency.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '📡 Send Now',
          style: 'destructive',
          onPress: doSendSOS,
        },
      ]
    );
  };

  const doSendSOS = async () => {
    setIsSending(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Required', 'Please allow location access to send SOS with your position.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = position.coords;

      if (!isWithinCabadbaran(latitude, longitude)) {
        Alert.alert('Outside Service Area', OUTSIDE_CITY_MESSAGE);
        return;
      }

      let locationAddress: string | undefined;
      try {
        const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (geo) {
          locationAddress = [geo.street, geo.city, geo.region, geo.country].filter(Boolean).join(', ');
        }
      } catch { /* address optional */ }

      await sendSOS({
        incident_type: 'Emergency',
        incident_description: 'SOS alert triggered from mobile app.',
        latitude,
        longitude,
        location_address: locationAddress,
      });

      setSosSent(true);
      Alert.alert(
        '✅ SOS Sent!',
        'Your emergency alert has been dispatched. Help is on the way. Stay calm and stay on the line.',
        [{ text: 'OK', onPress: () => setSosSent(false) }]
      );
    } catch (err: any) {
      Alert.alert('Failed', err.message || 'Could not send SOS. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login' as Href);
        },
      },
    ]);
  };

  const fullName = user ? `${user.first_name} ${user.last_name}` : 'User';
  const initial = user ? user.first_name.charAt(0).toUpperCase() : 'U';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── HEADER ─────────────────────────────────────── */}
        <ImageBackground
          source={AppImages.ambulance1}
          style={styles.headerBg}
          imageStyle={styles.headerImg}
        >
          <View style={styles.headerOverlay}>
            <Animated.View style={[styles.headerInner, { opacity: headerFade }]}>
              {/* Top row */}
              <View style={styles.headerRow}>
                <View style={styles.statusPill}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>Emergency Ready</Text>
                </View>
                <TouchableOpacity onPress={handleSignOut} style={styles.signOutPill}>
                  <Text style={styles.signOutText}>Sign Out</Text>
                </TouchableOpacity>
              </View>

              {/* User greeting */}
              <View style={styles.greetRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initial}</Text>
                </View>
                <View style={styles.greetText}>
                  <Text style={styles.greetSmall}>Welcome back,</Text>
                  <Text style={styles.greetName}>{fullName}</Text>
                  <Text style={styles.greetCity}>📍 Cabadbaran City, Agusan del Norte</Text>
                </View>
              </View>
            </Animated.View>
          </View>
        </ImageBackground>

        {/* ── SOS CARD ────────────────────────────────────── */}
        <View style={styles.sosCard}>
          <View style={styles.sosCardTop}>
            <Text style={styles.sosCardLabel}>🚨 Emergency Alert</Text>
            <Text style={styles.sosCardSub}>
              {sosSent
                ? 'Responders are on the way!'
                : 'Press the SOS button if you need immediate help'}
            </Text>
          </View>

          {/* Pulsing SOS */}
          <View style={styles.sosArea}>
            <Animated.View style={[styles.pulseRing, {
              transform: [{ scale: pulseAnim1 }],
              opacity: pulseAnim1.interpolate({ inputRange: [1, 2.0], outputRange: [0.3, 0] }),
            }]} />
            <Animated.View style={[styles.pulseRing, styles.pulseRing2, {
              transform: [{ scale: pulseAnim2 }],
              opacity: pulseAnim2.interpolate({ inputRange: [1, 2.0], outputRange: [0.2, 0] }),
            }]} />
            <Animated.View style={[styles.pulseRing, styles.pulseRing3, {
              transform: [{ scale: pulseAnim3 }],
              opacity: pulseAnim3.interpolate({ inputRange: [1, 2.0], outputRange: [0.12, 0] }),
            }]} />

            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity
                style={[styles.sosBtn, sosSent && styles.sosBtnSent]}
                onPress={handleSOSPress}
                activeOpacity={1}
                disabled={isSending}
              >
                {isSending ? (
                  <ActivityIndicator color="#fff" size="large" />
                ) : (
                  <>
                    <Text style={styles.sosBtnText}>{sosSent ? '✓' : 'SOS'}</Text>
                    <Text style={styles.sosBtnSub}>
                      {sosSent ? 'Sent!' : 'PRESS'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>

          <Text style={styles.sosHint}>
            {isSending ? 'Getting your location...' : 'Hold to send · Location auto-detected'}
          </Text>
        </View>

        {/* ── QUICK FACTS ─────────────────────────────────── */}
        <View style={styles.factsRow}>
          <View style={[styles.factCard, { borderTopColor: '#E53935' }]}>
            <Text style={styles.factValue}>24/7</Text>
            <Text style={styles.factLabel}>Available</Text>
          </View>
          <View style={[styles.factCard, { borderTopColor: '#2196F3' }]}>
            <Text style={styles.factValue}>4</Text>
            <Text style={styles.factLabel}>Stations</Text>
          </View>
          <View style={[styles.factCard, { borderTopColor: '#4CAF50' }]}>
            <Text style={styles.factValue}>Free</Text>
            <Text style={styles.factLabel}>Service</Text>
          </View>
        </View>

        {/* ── SERVICES ────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Emergency Services</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.servicesScroll}
        >
          {SERVICES.map((svc) => (
            <View key={svc.label} style={styles.svcCard}>
              <Image source={svc.image} style={styles.svcImage} resizeMode="cover" />
              <View style={[styles.svcOverlay, { backgroundColor: svc.color + 'cc' }]} />
              <View style={styles.svcContent}>
                <Text style={styles.svcIcon}>{svc.icon}</Text>
                <Text style={styles.svcLabel}>{svc.label}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* ── TIPS ────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Emergency Tips</Text>
        <View style={styles.tipsCard}>
          <Image source={AppImages.firstAid2} style={styles.tipsBg} resizeMode="cover" />
          <View style={styles.tipsOverlay} />
          <View style={styles.tipsContent}>
            <Text style={styles.tipsTitle}>Stay Calm. Stay Safe.</Text>
            <Text style={styles.tipsList}>{'➤ Press SOS to alert responders\n➤ Stay on the line after sending\n➤ Move to a safe location if possible\n➤ Follow responder instructions'}</Text>
          </View>
        </View>

        {/* ── WARNING ─────────────────────────────────────── */}
        <View style={styles.warningCard}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <View style={styles.warningText}>
            <Text style={styles.warningTitle}>Important Reminder</Text>
            <Text style={styles.warningBody}>Only use SOS in a real emergency. Misuse may delay help for others who need it.</Text>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f4f7' },
  scrollContent: { flexGrow: 1, paddingBottom: 40 },

  /* Header */
  headerBg: { width: '100%', minHeight: 200 },
  headerImg: { resizeMode: 'cover' },
  headerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(183,28,28,0.80)',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 44,
  },
  headerInner: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#69F0AE',
    shadowColor: '#69F0AE',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 4,
  },
  statusText: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  signOutPill: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  signOutText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  greetRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: '#E53935' },
  greetText: { flex: 1 },
  greetSmall: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  greetName: { fontSize: 22, fontWeight: '800', color: '#fff', lineHeight: 28 },
  greetCity: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 3 },

  /* SOS Card */
  sosCard: {
    backgroundColor: '#fff',
    marginHorizontal: 18,
    marginTop: -22,
    borderRadius: 24,
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 10,
  },
  sosCardTop: { alignItems: 'center', marginBottom: 24 },
  sosCardLabel: { fontSize: 18, fontWeight: '800', color: '#1a1a1a', letterSpacing: 0.3 },
  sosCardSub: { fontSize: 13, color: '#999', marginTop: 6, textAlign: 'center', lineHeight: 19 },
  sosArea: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  pulseRing: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#E53935',
  },
  pulseRing2: { width: 160, height: 160, borderRadius: 80 },
  pulseRing3: { width: 160, height: 160, borderRadius: 80 },
  sosBtn: {
    width: 145,
    height: 145,
    borderRadius: 72.5,
    backgroundColor: '#E53935',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 14,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  sosBtnSent: { backgroundColor: '#43A047' },
  sosBtnText: { fontSize: 38, fontWeight: '900', color: '#fff', letterSpacing: 2 },
  sosBtnSub: { fontSize: 11, color: 'rgba(255,255,255,0.8)', fontWeight: '700', letterSpacing: 2, marginTop: 2 },
  sosHint: { fontSize: 12, color: '#bbb', textAlign: 'center' },

  /* Quick facts */
  factsRow: {
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 16,
    gap: 10,
  },
  factCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  factValue: { fontSize: 20, fontWeight: '900', color: '#1a1a1a' },
  factLabel: { fontSize: 11, color: '#888', fontWeight: '600', marginTop: 3 },

  /* Services */
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1a1a1a',
    marginHorizontal: 22,
    marginTop: 24,
    marginBottom: 12,
  },
  servicesScroll: { paddingHorizontal: 18, gap: 12 },
  svcCard: {
    width: (SW - 60) / 2.1,
    height: 110,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  svcImage: { width: '100%', height: '100%' },
  svcOverlay: { ...StyleSheet.absoluteFillObject },
  svcContent: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: 12,
  },
  svcIcon: { fontSize: 20, marginBottom: 2 },
  svcLabel: { fontSize: 13, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },

  /* Tips */
  tipsCard: {
    marginHorizontal: 18,
    marginTop: 4,
    height: 150,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  tipsBg: { width: '100%', height: '100%' },
  tipsOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20,20,20,0.72)',
  },
  tipsContent: {
    ...StyleSheet.absoluteFillObject,
    padding: 18,
    justifyContent: 'center',
  },
  tipsTitle: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 8 },
  tipsList: { fontSize: 12, color: 'rgba(255,255,255,0.85)', lineHeight: 20 },

  /* Warning */
  warningCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF8E1',
    marginHorizontal: 18,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderLeftWidth: 5,
    borderLeftColor: '#FFC107',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  warningIcon: { fontSize: 22, marginTop: 2 },
  warningText: { flex: 1 },
  warningTitle: { fontSize: 13, fontWeight: '800', color: '#795548', marginBottom: 4 },
  warningBody: { fontSize: 12, color: '#795548', lineHeight: 18 },
});
