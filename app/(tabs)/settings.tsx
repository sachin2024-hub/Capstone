import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { router, Href } from 'expo-router';
import { useLang, Language } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { getMyIncidents } from '@/services/incidentService';
import { acceptPolicy } from '@/utils/policyUtils';

interface DispatchInfo {
  dispatch_id: number;
  dispatch_status: string;
  responders?: { first_name: string; last_name: string; responder_type: string };
}
interface Incident {
  incident_id: number;
  incident_type: string;
  incident_description: string;
  incident_status: string;
  priority_level: string;
  date_reported: string;
  dispatch?: DispatchInfo | DispatchInfo[];
}

const STATUS_COLORS: Record<string, string> = {
  Resolved: '#4CAF50',
  Cancelled: '#9E9E9E',
};

const LANG_OPTIONS: { value: Language; label: string; flag: string; sub: string }[] = [
  { value: 'en', label: 'English', flag: '🇺🇸', sub: 'English (default)' },
  { value: 'fil', label: 'Filipino', flag: '🇵🇭', sub: 'Filipino / Tagalog' },
];

export default function SettingsScreen() {
  const { t, lang, setLang } = useLang();
  const { user, signOut } = useAuth();

  const [showArchive, setShowArchive] = useState(false);
  const [archived, setArchived] = useState<Incident[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState('');

  const loadArchive = useCallback(async () => {
    setArchiveLoading(true);
    setArchiveError('');
    try {
      const data: Incident[] = await getMyIncidents();
      setArchived(data.filter((i) => ['Resolved', 'Cancelled', 'Archived'].includes(i.incident_status)));
    } catch (e: any) {
      setArchiveError(e.message || 'Failed to load archive.');
    } finally {
      setArchiveLoading(false);
    }
  }, []);

  useEffect(() => {
    if (showArchive) loadArchive();
  }, [showArchive, loadArchive]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('en-PH', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const getDispatch = (inc: Incident): DispatchInfo | null => {
    if (!inc.dispatch) return null;
    return Array.isArray(inc.dispatch) ? inc.dispatch[0] : inc.dispatch;
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.settings}</Text>
        <Text style={styles.headerSub}>RapidRescue · Cabadbaran City</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.first_name?.[0]?.toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {user?.first_name} {user?.last_name}
            </Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
        </View>

        {/* Language */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🌐 {t.language}</Text>
          <Text style={styles.sectionDesc}>{t.languageDesc}</Text>
          <View style={styles.langRow}>
            {LANG_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.langBtn, lang === opt.value && styles.langBtnActive]}
                onPress={() => setLang(opt.value)}
                activeOpacity={0.8}
              >
                <Text style={styles.langFlag}>{opt.flag}</Text>
                <Text style={[styles.langLabel, lang === opt.value && styles.langLabelActive]}>
                  {opt.label}
                </Text>
                <Text style={[styles.langSub, lang === opt.value && styles.langSubActive]}>
                  {opt.sub}
                </Text>
                {lang === opt.value && (
                  <View style={styles.langCheck}>
                    <Text style={styles.langCheckText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Archive */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📁 {t.archive}</Text>
          <Text style={styles.sectionDesc}>{t.archiveDesc}</Text>
          <TouchableOpacity
            style={styles.archiveBtn}
            onPress={() => setShowArchive(true)}
            activeOpacity={0.85}
          >
            <Text style={styles.archiveBtnText}>📂 View Archive</Text>
          </TouchableOpacity>
        </View>

        {/* Privacy Policy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📄 Privacy Policy & Terms</Text>
          <Text style={styles.sectionDesc}>Read our full privacy policy and terms of use</Text>
          <TouchableOpacity
            style={styles.policyBtn}
            onPress={() => router.push({ pathname: '/policy', params: { from: 'settings' } } as any)}
            activeOpacity={0.85}
          >
            <Text style={styles.policyBtnText}>📋 View Policy</Text>
          </TouchableOpacity>
        </View>

        {/* App info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ℹ️ {t.appInfo}</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>App</Text>
            <Text style={styles.infoValue}>RapidRescue</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t.version}</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>City</Text>
            <Text style={styles.infoValue}>Cabadbaran City, Agusan del Norte</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Agency</Text>
            <Text style={styles.infoValue}>DRRMO</Text>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() =>
            Alert.alert(
              'Log Out',
              'Are you sure you want to log out?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Log Out',
                  style: 'destructive',
                  onPress: async () => {
                    await signOut();
                    router.replace('/(auth)/login' as Href);
                  },
                },
              ]
            )
          }
          activeOpacity={0.85}
        >
          <Text style={styles.logoutText}>🚪 Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>Powered by Cabadbaran City DRRMO</Text>
      </ScrollView>

      {/* Archive Modal */}
      <Modal
        visible={showArchive}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowArchive(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>📁 {t.archive}</Text>
            <TouchableOpacity onPress={() => setShowArchive(false)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.modalSub}>{t.archiveDesc}</Text>

          {archiveLoading ? (
            <View style={styles.archiveCenter}>
              <ActivityIndicator size="large" color="#E53935" />
            </View>
          ) : archiveError ? (
            <View style={styles.archiveCenter}>
              <Text style={styles.archiveErrorText}>{archiveError}</Text>
              <TouchableOpacity onPress={loadArchive} style={styles.retryBtn}>
                <Text style={styles.retryText}>{t.retry}</Text>
              </TouchableOpacity>
            </View>
          ) : archived.length === 0 ? (
            <View style={styles.archiveCenter}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyTitle}>{t.archiveEmpty}</Text>
              <Text style={styles.emptyText}>{t.archiveEmptyText}</Text>
            </View>
          ) : (
            <FlatList
              data={archived}
              keyExtractor={(item) => String(item.incident_id)}
              contentContainerStyle={styles.archiveList}
              renderItem={({ item }) => {
                const dispatch = getDispatch(item);
                const responder = dispatch?.responders;
                const color = STATUS_COLORS[item.incident_status] || '#9E9E9E';
                return (
                  <View style={styles.archiveCard}>
                    <View style={styles.archiveCardHeader}>
                      <Text style={styles.archiveCardId}>
                        #{item.incident_id} · {item.incident_type}
                      </Text>
                      <View style={[styles.archiveBadge, { backgroundColor: color }]}>
                        <Text style={styles.archiveBadgeText}>{item.incident_status}</Text>
                      </View>
                    </View>
                    {responder && (
                      <Text style={styles.archiveRespText}>
                        🚑 {responder.first_name} {responder.last_name} — {responder.responder_type}
                      </Text>
                    )}
                    {item.incident_description ? (
                      <Text style={styles.archiveDesc} numberOfLines={2}>
                        {item.incident_description}
                      </Text>
                    ) : null}
                    <View style={styles.archiveFooter}>
                      <Text style={styles.archivePriority}>
                        {t.priority}: {item.priority_level || 'N/A'}
                      </Text>
                      <Text style={styles.archiveDate}>{formatDate(item.date_reported)}</Text>
                    </View>
                  </View>
                );
              }}
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },

  header: {
    backgroundColor: '#E53935',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },

  content: { padding: 16, paddingBottom: 40 },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E53935',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: '#fff' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
  profileEmail: { fontSize: 12, color: '#888', marginTop: 2 },

  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#1a1a1a', marginBottom: 4 },
  sectionDesc: { fontSize: 12, color: '#888', marginBottom: 14 },

  langRow: { flexDirection: 'row', gap: 10 },
  langBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e8e8e8',
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#fafafa',
    position: 'relative',
  },
  langBtnActive: {
    borderColor: '#E53935',
    backgroundColor: '#fff5f5',
  },
  langFlag: { fontSize: 28, marginBottom: 6 },
  langLabel: { fontSize: 14, fontWeight: '700', color: '#444' },
  langLabelActive: { color: '#E53935' },
  langSub: { fontSize: 10, color: '#aaa', marginTop: 2, textAlign: 'center' },
  langSubActive: { color: '#c62828' },
  langCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#E53935',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  langCheckText: { color: '#fff', fontSize: 10, fontWeight: '800' },

  archiveBtn: {
    backgroundColor: '#E53935',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  archiveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  policyBtn: {
    backgroundColor: '#1565c0',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  policyBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  infoLabel: { fontSize: 13, color: '#888' },
  infoValue: { fontSize: 13, color: '#1a1a1a', fontWeight: '600', flex: 1, textAlign: 'right' },

  logoutBtn: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#ffcdd2',
    marginBottom: 16,
  },
  logoutText: { color: '#E53935', fontWeight: '700', fontSize: 15 },

  footer: { textAlign: 'center', fontSize: 11, color: '#ccc', marginTop: 4 },

  /* Archive Modal */
  modalContainer: { flex: 1, backgroundColor: '#f5f5f5' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E53935',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  closeBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  modalSub: {
    fontSize: 12,
    color: '#888',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  archiveCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  archiveErrorText: { color: '#E53935', textAlign: 'center', marginBottom: 12 },
  retryBtn: {
    backgroundColor: '#E53935',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#fff', fontWeight: '700' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#444', marginBottom: 8 },
  emptyText: { fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 20 },

  archiveList: { padding: 16, gap: 12 },
  archiveCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 10,
  },
  archiveCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  archiveCardId: { fontSize: 12, fontWeight: '700', color: '#555', flex: 1 },
  archiveBadge: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  archiveBadgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  archiveRespText: { fontSize: 12, color: '#2e7d32', fontWeight: '600', marginBottom: 4 },
  archiveDesc: { fontSize: 12, color: '#666', lineHeight: 17, marginBottom: 8 },
  archiveFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 8,
  },
  archivePriority: { fontSize: 11, color: '#888', fontWeight: '600' },
  archiveDate: { fontSize: 11, color: '#bbb' },
});
