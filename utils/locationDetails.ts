import * as Location from 'expo-location';
import { BARANGAY_CENTROIDS, OFFICIAL_BARANGAYS } from '@/constants/barangays';

export type LocationDetails = {
  purok: string;
  area: string;
  barangay: string;
  city: string;
  display: string;
};

function normalizeText(value: string | null | undefined): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchOfficialBarangay(...sources: (string | null | undefined)[]): string {
  for (const src of sources) {
    if (!src) continue;
    const text = normalizeText(src);

    const poblacionMatch = text.match(/poblacion\s*(\d{1,2})/i);
    if (poblacionMatch) {
      const num = Number(poblacionMatch[1]);
      if (num >= 1 && num <= 12) return `Poblacion ${num}`;
    }

    for (const name of OFFICIAL_BARANGAYS) {
      const normalizedName = normalizeText(name);
      const pattern = new RegExp(`\\b${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (pattern.test(text)) return name;
    }

    const brgyMatch = String(src).match(/barangay\s+([^,]+)/i);
    if (brgyMatch) {
      const inner = matchOfficialBarangay(brgyMatch[1]);
      if (inner) return inner;
    }
  }
  return '';
}

function nearestBarangay(lat: number, lng: number): string {
  let best = BARANGAY_CENTROIDS[0];
  let bestDist = Infinity;

  for (const barangay of BARANGAY_CENTROIDS) {
    const d = Math.hypot(lat - barangay.lat, lng - barangay.lng);
    if (d < bestDist) {
      bestDist = d;
      best = barangay;
    }
  }

  return best.name;
}

function extractPurok(...sources: (string | null | undefined)[]): string {
  for (const src of sources) {
    if (!src) continue;
    const text = String(src);
    const patterns = [
      /purok\s*(\d+[a-z]?)/i,
      /prk\.?\s*(\d+[a-z]?)/i,
      /\bp[\s.-]*(\d+[a-z]?)\b/i,
    ];
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) return `Purok ${match[1]}`;
    }
  }
  return '';
}

function extractAreaLabel(
  nAddr: Record<string, string | undefined>,
  barangay: string
): string {
  const road = nAddr.road || nAddr.residential || nAddr.pedestrian;
  if (road) return road;

  const place = nAddr.hamlet || nAddr.neighbourhood || nAddr.quarter;
  if (place) {
    const norm = normalizeText(place);
    const brgyNorm = normalizeText(barangay);
    if (!brgyNorm || !norm.includes(brgyNorm)) return place;
  }

  if (barangay) return `Near Barangay ${barangay}`;
  return '';
}

async function fetchNominatim(lat: number, lng: number) {
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}` +
      '&format=json&addressdetails=1&zoom=18';
    const res = await fetch(url, {
      headers: { 'User-Agent': 'RapidRescue-Mobile/1.0' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function resolveLocationDetails(
  lat: number,
  lng: number
): Promise<LocationDetails> {
  const city = 'Cabadbaran City';

  let expoGeo: Location.LocationGeocodedAddress | null = null;
  try {
    const [geo] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    expoGeo = geo || null;
  } catch {
    /* optional */
  }

  const nominatim = await fetchNominatim(lat, lng);
  const nAddr = nominatim?.address || {};

  const purok = extractPurok(
    nAddr.quarter,
    nAddr.neighbourhood,
    nAddr.hamlet,
    nAddr.road,
    nAddr.house_number,
    expoGeo?.street,
    expoGeo?.name,
    nominatim?.display_name
  );

  // GPS coordinates are the source of truth for barangay
  let barangay = nearestBarangay(lat, lng);

  const geocodedBarangay = matchOfficialBarangay(
    nAddr.village,
    nAddr.suburb,
    nAddr.neighbourhood,
    nAddr.city_district,
    nAddr.town,
    nAddr.municipality,
    expoGeo?.district,
    expoGeo?.subregion,
    expoGeo?.name,
    nominatim?.display_name
  );

  if (geocodedBarangay && geocodedBarangay === barangay) {
    barangay = geocodedBarangay;
  }

  const area = purok ? '' : extractAreaLabel(nAddr, barangay);

  const parts = [
    purok || area || null,
    barangay ? `Barangay ${barangay}` : null,
    city,
  ].filter(Boolean);

  return {
    purok: purok || '',
    area,
    barangay,
    city,
    display: parts.join(', '),
  };
}

export function formatLocationPayload(details: LocationDetails) {
  return JSON.stringify({
    purok: details.purok,
    area: details.area,
    barangay: details.barangay,
    city: details.city,
    display: details.display,
  });
}
