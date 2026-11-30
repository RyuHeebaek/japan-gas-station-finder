import React from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import type { StationWithDistance } from '../types/station';

interface StationMapProps {
  mapRef: React.RefObject<MapView | null>;
  stations: StationWithDistance[];
  selectedStationId: string | null;
  followUserLocation: boolean;
  onDisableFollow: () => void;
  onSelectStation: (station: StationWithDistance) => void;
}

const INITIAL_REGION = {
  latitude: 35.6661,
  longitude: 139.7041,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const StationMap = ({
  mapRef,
  stations,
  selectedStationId,
  followUserLocation,
  onDisableFollow,
  onSelectStation,
}: StationMapProps) => {
  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      showsUserLocation={true}
      showsMyLocationButton={true}
      initialRegion={INITIAL_REGION}
      onPanDrag={() => {
        if (followUserLocation) {
          onDisableFollow();
        }
      }}
    >
      {stations.map(station => (
        <Marker
          key={station.id}
          coordinate={{
            latitude: station.latitude,
            longitude: station.longitude,
          }}
          title={station.name}
          description={`${station.fuelType}: ¥${station.price}`}
          onPress={() => onSelectStation(station)}
          pinColor={selectedStationId === station.id ? '#007AFF' : '#E53935'}
        />
      ))}
    </MapView>
  );
};

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});

export default StationMap;
