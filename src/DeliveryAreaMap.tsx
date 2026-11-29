import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import GoogleMap, { type MapPoint } from './GoogleMap';
import { api } from './api';

type Props = {
  initialPoint?: MapPoint;
  onUse: (point: MapPoint, pin: string) => void;
};

export default function DeliveryAreaMap({ initialPoint, onUse }: Props) {
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<{ address: string; coordinates: MapPoint }[]>([]);
  const [searchStatus, setSearchStatus] = useState('');
  const [point, setPoint] = useState(initialPoint);
  const [focusPoint, setFocusPoint] = useState<MapPoint>();
  const [busy, setBusy] = useState<'gps' | 'area'>();
  const [error, setError] = useState('');
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const response = await api<{ matches: typeof matches; unavailable: boolean }>(
          'address-search?coordinates=1&q=' + encodeURIComponent(text)
        );
        if (!active) return;
        if (response.unavailable) throw new Error();
        setMatches(response.matches.slice(0, 3));
        setSearchStatus(response.matches.length ? '' : 'No matches. Try a landmark or tap the map.');
      } catch {
        if (active) setSearchStatus('Search unavailable. You can still tap the map.');
      }
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  function changeQuery(text: string) {
    setMatches([]);
    setSearchStatus('');
    setQuery(text);
  }

  function pick(next: MapPoint) {
    Keyboard.dismiss();
    changeQuery('');
    request.current++;
    setPoint(next);
    setBusy(undefined);
    setError('');
  }

  async function useGps() {
    const id = ++request.current;
    Keyboard.dismiss();
    changeQuery('');
    setBusy('gps');
    setError('');
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (id !== request.current) return;
      if (!granted) throw new Error('Tap the map to choose your delivery area.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (id !== request.current) return;
      const next = { lat: coords.latitude, lng: coords.longitude };
      setPoint(next);
      setFocusPoint(next);
    } catch (e) {
      if (id === request.current) setError(e instanceof Error ? e.message : 'Could not get your location.');
    } finally {
      if (id === request.current) setBusy(undefined);
    }
  }

  async function confirm() {
    if (!point) return;
    const id = ++request.current;
    setBusy('area');
    setError('');
    try {
      const result = await api<{ suggestion: { pin: string } | null }>(
        'locate?' + new URLSearchParams({ lat: String(point.lat), lng: String(point.lng) })
      );
      if (id !== request.current) return;
      if (!result.suggestion) throw new Error('No participating shop within 3 km. Try another point.');
      onUse(point, result.suggestion.pin);
    } catch (e) {
      if (id === request.current) setError(e instanceof Error ? e.message : 'Could not check delivery here.');
    } finally {
      if (id === request.current) setBusy(undefined);
    }
  }

  return <>
    <View style={styles.search}>
      <TextInput accessibilityLabel="Search for an area or landmark" placeholder="Search for an area or landmark"
        value={query} onChangeText={changeQuery} style={styles.input} autoCorrect={false}/>
      {matches.map(match => (
        <Pressable accessibilityRole="button" key={match.address} style={styles.result} onPress={() => {
          pick(match.coordinates);
          setFocusPoint(match.coordinates);
        }}><Text numberOfLines={2}>{match.address}</Text></Pressable>
      ))}
      {matches.length > 0 && <Text style={styles.credit}>Search data © OpenStreetMap contributors</Text>}
      {!!searchStatus && <Text accessibilityLiveRegion="polite">{searchStatus}</Text>}
    </View>
    <GoogleMap point={point} markerTitle="Selected delivery area" focusPoint={focusPoint} onPick={pick} />
    <View style={styles.panel}>
      <Text accessibilityLiveRegion="polite" style={{ color: error ? '#9b2828' : '#183d30' }}>
        {error || (point ? 'Tap another spot to move the pin.' : 'Tap the map to choose a delivery area.')}
      </Text>
      <Pressable accessibilityRole="button" disabled={!!busy} onPress={useGps} style={styles.gps}>
        <Text style={styles.gpsText}>{busy === 'gps' ? 'Finding your location…' : 'Use my current location'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" disabled={!point || !!busy} onPress={confirm}
        style={[styles.confirm, (!point || !!busy) && { opacity: 0.5 }]}>
        <Text style={styles.confirmText}>{busy === 'area' ? 'Checking nearby shops…' : 'Use this delivery area'}</Text>
      </Pressable>
    </View>
  </>;
}
const styles = StyleSheet.create({
  search: { paddingHorizontal: 16, paddingVertical: 8, gap: 4, backgroundColor: 'white' },
  input: { paddingHorizontal: 12, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: '#d5ded7', color: '#183d30' },
  result: { minHeight: 40, justifyContent: 'center', paddingVertical: 4 },
  credit: { fontSize: 12, color: '#516057' },
  panel: { padding: 16, gap: 8, backgroundColor: 'white' },
  gps: { minHeight: 44, justifyContent: 'center' },
  gpsText: { fontSize: 16, fontWeight: '600', color: '#19523d' },
  confirm: { minHeight: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#19523d' },
  confirmText: { color: 'white', fontWeight: '700', fontSize: 16 },
});
