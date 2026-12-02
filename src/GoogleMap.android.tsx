import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import type { MapPoint, MapProps } from './GoogleMap';

const asCoordinate = ({ lat, lng }: MapPoint) => ({ latitude: lat, longitude: lng });
const closeUp = (point: MapPoint) => ({
  ...asCoordinate(point), latitudeDelta: 0.012, longitudeDelta: 0.012,
});
const india = { latitude: 22.7, longitude: 79.2, latitudeDelta: 25, longitudeDelta: 25 };

export default function GoogleMap({ point, markerTitle, onPick, focusPoint }: MapProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const [initialRegion] = useState(() => point ? closeUp(point) : india);
  const latitude = focusPoint?.lat;
  const longitude = focusPoint?.lng;
  useEffect(() => {
    if (ready && latitude !== undefined && longitude !== undefined) {
      map.current?.animateToRegion(closeUp({ lat: latitude, lng: longitude }), 300);
    }
  }, [latitude, longitude, ready]);

  return (
    <View style={{ flex: 1 }}>
      <MapView ref={map} provider={PROVIDER_GOOGLE} style={StyleSheet.absoluteFill}
        initialRegion={initialRegion} toolbarEnabled={false} zoomControlEnabled
        onMapReady={() => setReady(true)}
        onPress={onPick ? event => {
          const { latitude, longitude } = event.nativeEvent.coordinate;
          onPick({ lat: latitude, lng: longitude });
        } : undefined}>
        {point && <Marker coordinate={asCoordinate(point)} title={markerTitle} />}
      </MapView>
    </View>
  );
}
