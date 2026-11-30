import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import type MapView from 'react-native-maps';
import { PERMISSIONS, RESULTS, request } from 'react-native-permissions';
import Geolocation, {
  type GeolocationResponse,
} from '@react-native-community/geolocation';
import type { GeoError, GeoPosition } from '../types/station';

export type Coordinates = GeoPosition;

const DEFAULT_REGION_DELTA = 0.02;

export function useLocationTracking() {
  const [currentPosition, setCurrentPosition] = useState<GeoPosition | null>(
    null,
  );
  const [followUserLocation, setFollowUserLocation] = useState(true);
  const mapRef = useRef<MapView>(null);
  const followRef = useRef(followUserLocation);
  const lastPositionRef = useRef<GeoPosition | null>(null);

  const moveMapTo = useCallback(
    (coords: GeoPosition, delta: number = DEFAULT_REGION_DELTA) => {
      mapRef.current?.animateToRegion({
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: delta,
        longitudeDelta: delta,
      });
    },
    [],
  );

  useEffect(() => {
    const wasFollowing = followRef.current;
    followRef.current = followUserLocation;
    if (!wasFollowing && followUserLocation && lastPositionRef.current) {
      moveMapTo(lastPositionRef.current);
    }
  }, [followUserLocation, moveMapTo]);

  useEffect(() => {
    let isCancelled = false;
    let watchId: number | null = null;
    let hasWatchUpdate = false;

    const applyPosition = (position: GeolocationResponse) => {
      if (isCancelled) {
        return;
      }
      const next: GeoPosition = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      const prev = lastPositionRef.current;
      if (
        prev &&
        prev.latitude === next.latitude &&
        prev.longitude === next.longitude
      ) {
        return;
      }
      lastPositionRef.current = next;
      setCurrentPosition(next);
      if (followRef.current) {
        moveMapTo(next);
      }
    };

    const startLocationTracking = async () => {
      const permission = Platform.select({
        ios: PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
        android: PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
      });
      if (!permission) {
        return;
      }

      const result = await request(permission);
      if (isCancelled) {
        return;
      }

      if (result !== RESULTS.GRANTED) {
        Alert.alert(
          '위치 권한 필요',
          '주변 주유소를 표시하려면 위치 권한이 필요합니다.',
          [
            { text: '취소', style: 'cancel' },
            { text: '설정 열기', onPress: () => Linking.openSettings() },
          ],
        );
        return;
      }

      Geolocation.getCurrentPosition(
        position => {
          if (!hasWatchUpdate) {
            applyPosition(position);
          }
        },
        (error: GeoError) => {
          console.warn('위치 가져오기 실패:', error);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );

      watchId = Geolocation.watchPosition(
        position => {
          hasWatchUpdate = true;
          applyPosition(position);
        },
        (error: GeoError) => {
          console.error('위치 추적 실패:', error);
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 10,
          interval: 10000,
          fastestInterval: 5000,
        },
      );
    };

    startLocationTracking().catch(error => {
      console.warn('위치 권한 요청 실패:', error);
    });

    return () => {
      isCancelled = true;
      if (watchId !== null) {
        Geolocation.clearWatch(watchId);
      }
    };
  }, [moveMapTo]);

  return {
    currentPosition,
    followUserLocation,
    setFollowUserLocation,
    mapRef,
    moveMapTo,
  };
}
