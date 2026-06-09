import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { getMyIncidents } from '@/services/incidentService';
import { useLang } from '@/context/LanguageContext';

interface DispatchInfo {
  dispatch_id: number;
  dispatch_status: string;
  dispatch_time?: string;
  responders?: {
    first_name: string;
    last_name: string;
    responder_type: string;
  };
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
  Pending: '#FFC107',
  'In Progress': '#2196F3',
  'En Route': '#1565C0',
  Arrived: '#2E7D32',
  Resolved: '#4CAF50',
  Cancelled: '#9E9E9E',
};


function getDispatch(inc: Incident): DispatchInfo | null {
  if (!inc.dispatch) return null;
  return Array.isArray(inc.dispatch) ? inc.dispatch[0] : inc.dispatch;
}

export default function MyAlertsScreen() {
  const { t } = useLang();

  const STATUS_MESSAGES: Record<string, string> = {
    Pending: t.status_Pending,
    'In Progress': t.status_InProgress,
    'En Route': t.status_EnRoute,
    Arrived: t.status_Arrived,
    Resolved: t.status_Resolved,
    Cancelled: t.status_Cancelled,
  };

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchIncidents = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError('');
    try {
      const data = await getMyIncidents();
      setIncidents(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load incidents.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchIncidents();
    const interval = setInterval(() => fetchIncidents(true), 10000);
    return () => clearInterval(interval);
  }, [fetchIncidents]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchIncidents(true);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const activeCount = incidents.filter(
    (i) => !['Resolved', 'Cancelled', 'Archived'].includes(i.incident_status)
  ).length;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#E53935" />
        <Text style={styles.loadingText}>Loading your alerts...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.myAlerts}</Text>
        <Text style={styles.headerSubtitle}>
          {activeCount > 0
            ? `${activeCount} ${t.activeAlerts}${activeCount !== 1 ? 's' : ''} — ${t.autoUpdates}`
            : `${incidents.length} ${t.totalIncidents}${incidents.length !== 1 ? 's' : ''}`}
        </Text>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => fetchIncidents()} style={styles.retryBtn}>
            <Text style={styles.retryText}>{t.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={incidents.filter((i) => !['Resolved', 'Cancelled', 'Archived'].includes(i.incident_status))}
          keyExtractor={(item) => String(item.incident_id)}
          contentContainerStyle={incidents.filter(i => !['Resolved', 'Cancelled', 'Archived'].includes(i.incident_status)).length === 0 ? styles.emptyContainer : styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#E53935']} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>🔔</Text>
              <Text style={styles.emptyTitle}>{t.noAlertsTitle}</Text>
              <Text style={styles.emptyText}>{t.noAlertsText}</Text>
            </View>
          }
          renderItem={({ item }) => {
            const dispatch = getDispatch(item);
            const responder = dispatch?.responders;
            const statusMsg = STATUS_MESSAGES[item.incident_status] || item.incident_status;
            const isActive = !['Resolved', 'Cancelled', 'Archived'].includes(item.incident_status);

            return (
              <View style={[styles.incidentCard, isActive && styles.incidentCardActive]}>
                <View style={styles.cardHeader}>
                  <View style={styles.typeTag}>
                    <Text style={styles.typeTagText}>#{item.incident_id} · {item.incident_type}</Text>
                  </View>
                  <View style={[styles.statusTag, { backgroundColor: STATUS_COLORS[item.incident_status] || '#9E9E9E' }]}>
                    <Text style={styles.statusTagText}>{item.incident_status}</Text>
                  </View>
                </View>

                <View style={styles.statusMessageBox}>
                  <Text style={styles.statusMessage}>{statusMsg}</Text>
                </View>

                {responder && (
                  <Text style={styles.responderText}>
                    🚑 {responder.first_name} {responder.last_name} — {responder.responder_type}
                  </Text>
                )}

                {dispatch?.dispatch_status && (
                  <Text style={styles.dispatchText}>
                    📡 {t.dispatch}: {dispatch.dispatch_status}
                  </Text>
                )}

                {item.incident_description ? (
                  <Text style={styles.description} numberOfLines={2}>{item.incident_description}</Text>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={styles.priorityText}>{t.priority}: {item.priority_level || 'N/A'}</Text>
                  <Text style={styles.dateText}>{formatDate(item.date_reported)}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 12,
    color: '#888',
    fontSize: 14,
  },
  header: {
    backgroundColor: '#E53935',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyBox: {
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#444',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
  },
  errorBox: {
    margin: 20,
    padding: 16,
    backgroundColor: '#FFEBEE',
    borderRadius: 12,
    alignItems: 'center',
  },
  errorText: {
    color: '#E53935',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
  },
  retryBtn: {
    backgroundColor: '#E53935',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  incidentCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  incidentCardActive: {
    borderColor: '#ffcdd2',
    backgroundColor: '#fffafa',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  typeTag: {
    backgroundColor: '#FFEBEE',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flex: 1,
  },
  typeTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E53935',
  },
  statusTag: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  statusMessageBox: {
    backgroundColor: '#e3f2fd',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#1565C0',
  },
  statusMessage: {
    fontSize: 13,
    color: '#0d47a1',
    fontWeight: '600',
    lineHeight: 18,
  },
  responderText: {
    fontSize: 12,
    color: '#2e7d32',
    fontWeight: '600',
    marginBottom: 4,
  },
  dispatchText: {
    fontSize: 11,
    color: '#666',
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 8,
  },
  priorityText: {
    fontSize: 12,
    color: '#888',
    fontWeight: '600',
  },
  dateText: {
    fontSize: 11,
    color: '#bbb',
  },
});
