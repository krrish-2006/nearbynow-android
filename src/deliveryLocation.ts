import * as Location from 'expo-location';
import type { MapPoint } from './GoogleMap';

export const validPin = /^[1-9]\d{5}$/;

async function withTimeout<T>(work: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

export async function currentPoint(): Promise<MapPoint> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error('Allow NearbyNow to access your location in Android settings, or enter an address.');
  if (!await Location.hasServicesEnabledAsync()) throw new Error('Turn on device location, then try again.');
  const { coords } = await withTimeout(
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
    18000, 'Your phone could not get a location fix. Try again or choose a point on the map.'
  );
  return { lat: coords.latitude, lng: coords.longitude };
}

export async function describePoint(point: MapPoint) {
  try {
    const [result] = await withTimeout(
      Location.reverseGeocodeAsync({ latitude: point.lat, longitude: point.lng }),
      5000, 'Address lookup timed out.'
    );
    if (result && (!result.isoCountryCode || result.isoCountryCode === 'IN')) {
      const pin = result.postalCode?.trim() ?? '';
      return {
        city: result.city ?? result.subregion ?? '',
        area: result.district ?? result.street ?? '',
        address: result.streetNumber && result.street ? [result.streetNumber, result.street].join(' ') : '',
        pin: validPin.test(pin) ? pin : '',
      };
    }
  } catch {
    // GPS can succeed even when Android cannot resolve the street address.
  }
  return { city: '', area: '', address: '', pin: '' };
}
