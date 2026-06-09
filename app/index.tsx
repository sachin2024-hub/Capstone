import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { router, Href } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { hasPolicyBeenAccepted } from '@/utils/policyUtils';

export default function BootstrapScreen() {
  const { user, isLoading: authLoading } = useAuth();
  const [policyAccepted, setPolicyAccepted] = useState<boolean | null>(null);
  const hasNavigated = useRef(false);

  useEffect(() => {
    hasPolicyBeenAccepted().then(setPolicyAccepted);
  }, []);

  useEffect(() => {
    if (authLoading || policyAccepted === null) return;
    if (hasNavigated.current) return;
    hasNavigated.current = true;

    if (!policyAccepted) {
      router.replace('/policy' as Href);
    } else if (!user) {
      router.replace('/(auth)/login' as Href);
    } else {
      router.replace('/(tabs)' as Href);
    }
  }, [authLoading, policyAccepted, user]);

  return (
    <View style={styles.container}>
      <View style={styles.logoBadge}>
        <Text style={styles.logoPlus}>✚</Text>
      </View>
      <Text style={styles.title}>RapidRescue</Text>
      <Text style={styles.subtitle}>Cabadbaran City DRRMO</Text>
      <ActivityIndicator size="large" color="#E53935" style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E53935',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  logoPlus: { fontSize: 36, color: '#fff', fontWeight: '900' },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1a1a1a',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 36 },
  spinner: { marginTop: 8 },
});
