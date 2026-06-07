import React from 'react';
import { View, Text, StyleSheet, Image, ImageSourcePropType } from 'react-native';
import { AppImages } from '@/constants/images';

interface Props {
  image?: ImageSourcePropType;
  title?: string;
  subtitle?: string;
}

export default function AuthHeader({
  image = AppImages.ambulance1,
  title = 'RapidRescue',
  subtitle = 'Emergency Response at Your Fingertips',
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.imageWrap}>
        <Image source={image} style={styles.image} resizeMode="cover" />
        <View style={styles.imageOverlay} />
      </View>
      <Text style={styles.appName}>{title}</Text>
      <Text style={styles.tagline}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 24,
  },
  imageWrap: {
    width: 140,
    height: 100,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(229,57,53,0.15)',
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});
