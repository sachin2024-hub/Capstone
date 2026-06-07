import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';

interface Props {
  progress: number; // 0 = hidden, 1-4 = steps
  label: string;
  visible: boolean;
}

const STEPS = ['Connect', 'Verify', 'Load', 'Done'];

export default function LoginProgressBar({ progress, label, visible }: Props) {
  const lineAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    const pct = progress > 0 ? (progress - 1) / (STEPS.length - 1) : 0;
    Animated.timing(lineAnim, {
      toValue: pct,
      duration: 450,
      useNativeDriver: false,
    }).start();
  }, [progress, lineAnim, visible]);

  useEffect(() => {
    if (!visible) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [visible, pulseAnim]);

  if (!visible) return null;

  const lineWidth = lineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      {/* Step dots */}
      <View style={styles.stepsRow}>
        {STEPS.map((step, i) => {
          const stepNum = i + 1;
          const isActive = progress === stepNum;
          const isDone = progress > stepNum;
          return (
            <View key={step} style={styles.stepItem}>
              <Animated.View
                style={[
                  styles.dot,
                  isDone && styles.dotDone,
                  isActive && styles.dotActive,
                  isActive && { transform: [{ scale: pulseAnim }] },
                ]}
              >
                <Text style={[styles.dotText, (isActive || isDone) && styles.dotTextActive]}>
                  {isDone ? '✓' : stepNum}
                </Text>
              </Animated.View>
              <Text style={[styles.stepLabel, (isActive || isDone) && styles.stepLabelActive]}>
                {step}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Connecting line */}
      <View style={styles.lineTrack}>
        <Animated.View style={[styles.lineFill, { width: lineWidth }]} />
      </View>

      {/* Status label */}
      <Text style={styles.statusLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 22,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  dotActive: {
    backgroundColor: '#E53935',
    borderColor: '#E53935',
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 4,
    elevation: 4,
  },
  dotDone: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  dotText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#bbb',
  },
  dotTextActive: {
    color: '#fff',
  },
  stepLabel: {
    fontSize: 9,
    color: '#ccc',
    fontWeight: '600',
  },
  stepLabelActive: {
    color: '#E53935',
  },
  lineTrack: {
    height: 4,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginHorizontal: 14,
    marginBottom: 10,
    overflow: 'hidden',
  },
  lineFill: {
    height: '100%',
    backgroundColor: '#E53935',
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 12,
    color: '#E53935',
    fontWeight: '600',
    textAlign: 'center',
  },
});
