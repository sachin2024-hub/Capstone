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
  Modal,
} from 'react-native';
import { router, Href } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import * as Location from 'expo-location';
import { isWithinCabadbaran, OUTSIDE_CITY_MESSAGE } from '@/constants/cabadbaran';
import { sendSOS } from '@/services/incidentService';
import { AppImages } from '@/constants/images';
import { resolveLocationDetails, formatLocationPayload } from '@/utils/locationDetails';
import { getAccurateGpsPosition } from '@/utils/gpsLocation';

const { width: SW } = Dimensions.get('window');

const SERVICES = [
  { label: 'Medical', icon: '🏥', image: AppImages.firstAid, color: '#E53935' },
  { label: 'Ambulance', icon: '🚑', image: AppImages.ambulance2, color: '#D32F2F' },
  { label: 'First Aid', icon: '➕', image: AppImages.firstAid1, color: '#C62828' },
  { label: 'Rescue', icon: '🛟', image: AppImages.ambulance3, color: '#B71C1C' },
];

type SubOption = { label: string; icon: string; desc: string };

const PRIORITY_OPTIONS = [
  { value: 'Normal', icon: '🟡', desc: 'Minor or non-life-threatening', color: '#FFC107' },
  { value: 'High',   icon: '🔴', desc: 'Serious injury or danger',      color: '#E53935' },
  { value: 'Critical', icon: '🚨', desc: 'Life-threatening emergency',  color: '#B71C1C' },
];

const ACCIDENT_TYPES = [
  { type: 'Medical Emergency', icon: '🏥', desc: 'Illness, injury, or health crisis' },
  { type: 'Fire', icon: '🔥', desc: 'Building fire, wildfire, or smoke' },
  { type: 'Traffic Accident', icon: '🚗', desc: 'Vehicle collision or road incident' },
  { type: 'Natural Disaster', icon: '🌊', desc: 'Flood, landslide, or storm damage' },
  { type: 'Crime / Violence', icon: '🚨', desc: 'Assault, robbery, or threat' },
  { type: 'Drowning', icon: '💧', desc: 'Water-related emergency' },
  { type: 'Fall / Injury', icon: '🤕', desc: 'Fall, fracture, or serious wound' },
  { type: 'Other Emergency', icon: '⚠️', desc: 'Other urgent situation' },
];

const EMERGENCY_SUB_TYPES: Record<string, { title: string; subtitle: string; options: SubOption[] }> = {
  'Medical Emergency': {
    title: '🏥 What medical emergency?',
    subtitle: 'Select the specific medical situation.',
    options: [
      { label: 'Heart Attack / Cardiac', icon: '❤️', desc: 'Chest pain, heart problem' },
      { label: 'Stroke', icon: '🧠', desc: 'Sudden weakness, speech difficulty' },
      { label: 'Difficulty Breathing', icon: '😮‍💨', desc: 'Hard to breathe, asthma attack' },
      { label: 'Unconscious', icon: '😵', desc: 'Person is not responsive' },
      { label: 'Severe Bleeding', icon: '🩸', desc: 'Heavy blood loss' },
      { label: 'Allergic Reaction', icon: '🤧', desc: 'Severe allergy or anaphylaxis' },
      { label: 'Pregnancy Emergency', icon: '🤰', desc: 'Labor, pregnancy complication' },
      { label: 'Other Medical', icon: '⚠️', desc: 'Other medical emergency' },
    ],
  },
  Fire: {
    title: '🔥 What type of fire?',
    subtitle: 'Select the specific fire situation.',
    options: [
      { label: 'House / Building Fire', icon: '🏠', desc: 'Fire sa balay o building' },
      { label: 'Wildfire / Grass Fire', icon: '🌿', desc: 'Sunog sa kakahoyan o sagbot' },
      { label: 'Electrical Fire', icon: '⚡', desc: 'Sunog gikan sa kuryente' },
      { label: 'Kitchen Fire', icon: '🍳', desc: 'Sunog sa kusina' },
      { label: 'Smoke Only', icon: '💨', desc: 'Daghang aso, walay visible flame' },
      { label: 'Other Fire', icon: '⚠️', desc: 'Laing klase sa sunog' },
    ],
  },
  'Traffic Accident': {
    title: '🚗 Unsa ang nag-bangga?',
    subtitle: 'Pili kung unsa ang mga sakyanan nga involved.',
    options: [
      { label: 'Motorcycle (Solo)', icon: '🏍️', desc: 'Single motorcycle, walay ka-collide' },
      { label: 'Motorcycle vs Car', icon: '🏍️🚗', desc: 'Motor ug car ang nag-bangga' },
      { label: 'Motorcycle vs Tricycle', icon: '🏍️🛺', desc: 'Motor ug tricycle ang nag-bangga' },
      { label: 'Motorcycle vs Motorcycle', icon: '🏍️🏍️', desc: 'Duha ka motor ang nag-bangga' },
      { label: 'Car vs Car', icon: '🚗🚗', desc: 'Duha ka car ang nag-bangga' },
      { label: 'Car vs Tricycle', icon: '🚗🛺', desc: 'Car ug tricycle ang nag-bangga' },
      { label: 'Tricycle vs Tricycle', icon: '🛺🛺', desc: 'Duha ka tricycle ang nag-bangga' },
      { label: 'Vehicle vs Pedestrian', icon: '🚶', desc: 'Sakyanan nakabangga ug tawo' },
      { label: 'Other Traffic Accident', icon: '⚠️', desc: 'Laing klase sa road accident' },
    ],
  },
  'Natural Disaster': {
    title: '🌊 What natural disaster?',
    subtitle: 'Select the specific disaster type.',
    options: [
      { label: 'Flood', icon: '🌊', desc: 'Baha sa area' },
      { label: 'Landslide', icon: '⛰️', desc: 'Nahiagom o landslide' },
      { label: 'Earthquake', icon: '🫨', desc: 'Linog ug damage' },
      { label: 'Typhoon / Strong Wind', icon: '🌪️', desc: 'Kusog nga hangin o bagyo' },
      { label: 'Storm Surge', icon: '🌊', desc: 'Taas nga balod gikan sa dagat' },
      { label: 'Other Natural Disaster', icon: '⚠️', desc: 'Laing natural disaster' },
    ],
  },
  'Crime / Violence': {
    title: '🚨 What type of crime?',
    subtitle: 'Select the specific situation.',
    options: [
      { label: 'Physical Assault', icon: '👊', desc: 'Gipang-anhi o gipang-bunal' },
      { label: 'Robbery / Theft', icon: '💰', desc: 'Gikawatan o giholdap' },
      { label: 'Domestic Violence', icon: '🏠', desc: 'Violence sa sulod sa balay' },
      { label: 'Stabbing / Weapon', icon: '🔪', desc: 'Gipusil o gisaksak' },
      { label: 'Shooting', icon: '🔫', desc: 'Pagpusil o baril' },
      { label: 'Other Crime / Violence', icon: '⚠️', desc: 'Laing crime o violence' },
    ],
  },
  Drowning: {
    title: '💧 Where did drowning happen?',
    subtitle: 'Select the water location.',
    options: [
      { label: 'Swimming Pool', icon: '🏊', desc: 'Sa swimming pool' },
      { label: 'River / Creek', icon: '🏞️', desc: 'Sa sapa o river' },
      { label: 'Flood Water', icon: '🌊', desc: 'Sa baha' },
      { label: 'Sea / Beach', icon: '🏖️', desc: 'Sa dagat o beach' },
      { label: 'Other Drowning', icon: '⚠️', desc: 'Laing water emergency' },
    ],
  },
  'Fall / Injury': {
    title: '🤕 What type of injury?',
    subtitle: 'Select the specific injury.',
    options: [
      { label: 'Fall from Height', icon: '⬇️', desc: 'Nahulog gikan sa taas' },
      { label: 'Slip and Fall', icon: '🦶', desc: 'Nadulas ug nahulog' },
      { label: 'Fracture / Broken Bone', icon: '🦴', desc: 'Buak nga bukog' },
      { label: 'Head Injury', icon: '🤕', desc: 'Injury sa ulo' },
      { label: 'Cut / Laceration', icon: '🩹', desc: 'Samad o deep cut' },
      { label: 'Burn Injury', icon: '🔥', desc: 'Naunog' },
      { label: 'Other Fall / Injury', icon: '⚠️', desc: 'Laing injury' },
    ],
  },
  'Other Emergency': {
    title: '⚠️ What other emergency?',
    subtitle: 'Select the closest situation.',
    options: [
      { label: 'Power Outage Emergency', icon: '🔌', desc: 'Kuryente emergency' },
      { label: 'Gas Leak', icon: '⛽', desc: 'Gas leak o baho sa gas' },
      { label: 'Animal Attack', icon: '🐕', desc: 'Gigukod sa hayop' },
      { label: 'Missing Person', icon: '🔍', desc: 'Nawala nga tawo' },
      { label: 'Structural Collapse', icon: '🏚️', desc: 'Naguba ang building o structure' },
      { label: 'Other Emergency', icon: '⚠️', desc: 'Laing emergency' },
    ],
  },
};

export default function HomeScreen() {
  const { user, signOut } = useAuth();
  const [isSending, setIsSending] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [modalStep, setModalStep] = useState<'main' | 'sub'>('main');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('High');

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
    setSelectedType('');
    setSelectedCategory('');
    setModalStep('main');
    setShowTypeModal(true);
  };

  const handleSelectMainType = (category: string) => {
    setSelectedCategory(category);
    setModalStep('sub');
    setSelectedType('');
  };

  const handleSelectSubType = (subLabel: string) => {
    setSelectedType(`${selectedCategory} — ${subLabel}`);
  };

  const handleConfirmHelp = () => {
    if (!selectedType) {
      Alert.alert(
        'Select Type',
        modalStep === 'sub'
          ? 'Please select a specific option before sending help.'
          : 'Please choose what type of accident or emergency this is.'
      );
      return;
    }
    setShowTypeModal(false);
    setModalStep('main');
    setSelectedCategory('');
    doSendSOS(selectedType);
  };

  const handleCloseModal = () => {
    setShowTypeModal(false);
    setModalStep('main');
    setSelectedCategory('');
    setSelectedType('');
    setSelectedPriority('High');
  };

  const subConfig = selectedCategory ? EMERGENCY_SUB_TYPES[selectedCategory] : null;

  const doSendSOS = async (accidentType: string) => {
    setIsSending(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Required', 'Please allow location access to send your Help request with your position.');
        return;
      }

      const position = await getAccurateGpsPosition();
      const { latitude, longitude, accuracy } = position.coords;

      if (!isWithinCabadbaran(latitude, longitude)) {
        Alert.alert('Outside Service Area', OUTSIDE_CITY_MESSAGE);
        return;
      }

      const locationDetails = await resolveLocationDetails(latitude, longitude);

      await sendSOS({
        incident_type: accidentType,
        incident_description: `Help request — ${accidentType}. Sent from mobile app.`,
        latitude,
        longitude,
        location_address: formatLocationPayload(locationDetails),
        purok: locationDetails.purok,
        barangay: locationDetails.barangay,
        city: locationDetails.city,
        priority_level: selectedPriority,
      });

      setSosSent(true);
      Alert.alert(
        '✅ Help Requested!',
        `Type: ${accidentType}\n` +
          `Your location has been sent to DRRMO.\n\n` +
          `📍 ${locationDetails.purok || locationDetails.area || `Near Barangay ${locationDetails.barangay}`}\n` +
          `🏘️ Barangay ${locationDetails.barangay || 'Unknown'}\n` +
          `📡 GPS accuracy: ±${Math.round(accuracy ?? 0)}m\n\n` +
          `Responders are on the way. Stay calm and stay on the line.`,
        [{ text: 'OK', onPress: () => setSosSent(false) }]
      );
    } catch (err: any) {
      Alert.alert('Failed', err.message || 'Could not send your help request. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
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
                  <Text style={styles.signOutText}>Log Out</Text>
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
            <Text style={styles.sosCardLabel}>🚨 Request Emergency Help</Text>
            <Text style={styles.sosCardSub}>
              {sosSent
                ? 'Responders are on the way!'
                : 'Press the Help button if you need immediate assistance'}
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
                    <Text style={styles.sosBtnText}>{sosSent ? '✓' : 'HELP'}</Text>
                    <Text style={styles.sosBtnSub}>
                      {sosSent ? 'Sent!' : 'PRESS'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>

          <Text style={styles.sosHint}>
            {isSending ? 'Getting your location...' : 'Tap to request help · Location auto-detected'}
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
            <Text style={styles.tipsList}>{'➤ Press Help to alert responders\n➤ Stay on the line after sending\n➤ Move to a safe location if possible\n➤ Follow responder instructions'}</Text>
          </View>
        </View>

        {/* ── WARNING ─────────────────────────────────────── */}
        <View style={styles.warningCard}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <View style={styles.warningText}>
            <Text style={styles.warningTitle}>Important Reminder</Text>
            <Text style={styles.warningBody}>Only press Help in a real emergency. Misuse may delay assistance for others who genuinely need it.</Text>
          </View>
        </View>

      </ScrollView>

      {/* Accident type picker */}
      <Modal
        visible={showTypeModal}
        animationType="slide"
        transparent
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              {modalStep === 'sub' && (
                <TouchableOpacity
                  style={styles.modalBackBtn}
                  onPress={() => { setModalStep('main'); setSelectedCategory(''); setSelectedType(''); }}
                >
                  <Text style={styles.modalBackText}>← Back</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.modalTitle}>
                {modalStep === 'sub' && subConfig ? subConfig.title : '🚨 What type of emergency?'}
              </Text>
              <Text style={styles.modalSub}>
                {modalStep === 'sub' && subConfig
                  ? subConfig.subtitle
                  : 'Select the accident type so responders know what to prepare.'}
              </Text>
            </View>

            <ScrollView style={styles.typeList} showsVerticalScrollIndicator={false}>
              {modalStep === 'main' ? (
                ACCIDENT_TYPES.map((item) => (
                  <TouchableOpacity
                    key={item.type}
                    style={styles.typeOption}
                    onPress={() => handleSelectMainType(item.type)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.typeIcon}>{item.icon}</Text>
                    <View style={styles.typeInfo}>
                      <Text style={styles.typeLabel}>{item.type}</Text>
                      <Text style={styles.typeDesc}>{item.desc}</Text>
                    </View>
                    <Text style={styles.typeArrow}>›</Text>
                  </TouchableOpacity>
                ))
              ) : (
                subConfig?.options.map((item) => {
                  const fullType = `${selectedCategory} — ${item.label}`;
                  const active = selectedType === fullType;
                  return (
                    <TouchableOpacity
                      key={item.label}
                      style={[styles.typeOption, active && styles.typeOptionActive]}
                      onPress={() => handleSelectSubType(item.label)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.typeIcon}>{item.icon}</Text>
                      <View style={styles.typeInfo}>
                        <Text style={[styles.typeLabel, active && styles.typeLabelActive]}>{item.label}</Text>
                        <Text style={styles.typeDesc}>{item.desc}</Text>
                      </View>
                      {active && <Text style={styles.typeCheck}>✓</Text>}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            {/* Priority selector — shown once a specific type is selected */}
            {selectedType ? (
              <View style={styles.prioritySection}>
                <Text style={styles.priorityLabel}>⚡ Priority Level</Text>
                <View style={styles.priorityRow}>
                  {PRIORITY_OPTIONS.map((p) => {
                    const active = selectedPriority === p.value;
                    return (
                      <TouchableOpacity
                        key={p.value}
                        style={[
                          styles.priorityBtn,
                          active && { backgroundColor: p.color, borderColor: p.color },
                        ]}
                        onPress={() => setSelectedPriority(p.value)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.priorityBtnIcon}>{p.icon}</Text>
                        <Text style={[styles.priorityBtnText, active && styles.priorityBtnTextActive]}>
                          {p.value}
                        </Text>
                        <Text style={[styles.priorityBtnDesc, active && styles.priorityBtnDescActive]}>
                          {p.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={handleCloseModal}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSendBtn, !selectedType && styles.modalSendBtnDisabled]}
                onPress={handleConfirmHelp}
                disabled={!selectedType}
              >
                <Text style={styles.modalSendText}>📡 Send Help</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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

  /* Accident type modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: 24,
  },
  modalHeader: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalBackBtn: { marginBottom: 10 },
  modalBackText: { fontSize: 14, fontWeight: '700', color: '#E53935' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1a1a1a', marginBottom: 6 },
  modalSub: { fontSize: 13, color: '#888', lineHeight: 18 },
  typeArrow: { fontSize: 22, color: '#bbb', fontWeight: '300' },
  typeList: { paddingHorizontal: 16, paddingTop: 12, maxHeight: 380 },
  typeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#eee',
    backgroundColor: '#fafafa',
    marginBottom: 10,
    gap: 12,
  },
  typeOptionActive: {
    borderColor: '#E53935',
    backgroundColor: '#fff5f5',
  },
  typeIcon: { fontSize: 26 },
  typeInfo: { flex: 1 },
  typeLabel: { fontSize: 14, fontWeight: '700', color: '#333' },
  typeLabelActive: { color: '#E53935' },
  typeDesc: { fontSize: 11, color: '#999', marginTop: 2 },
  typeCheck: { fontSize: 18, color: '#E53935', fontWeight: '800' },
  modalActions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 14, fontWeight: '700', color: '#666' },
  modalSendBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#E53935',
    alignItems: 'center',
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  modalSendBtnDisabled: { backgroundColor: '#ccc', shadowColor: '#ccc' },
  modalSendText: { fontSize: 14, fontWeight: '800', color: '#fff' },

  /* Priority picker */
  prioritySection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  priorityLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#555',
    marginBottom: 10,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    backgroundColor: '#fafafa',
    gap: 3,
  },
  priorityBtnIcon: { fontSize: 18 },
  priorityBtnText: { fontSize: 12, fontWeight: '800', color: '#333' },
  priorityBtnTextActive: { color: '#fff' },
  priorityBtnDesc: { fontSize: 9, color: '#999', textAlign: 'center', lineHeight: 12 },
  priorityBtnDescActive: { color: 'rgba(255,255,255,0.8)' },
});
