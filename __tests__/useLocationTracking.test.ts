import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import { request, RESULTS } from 'react-native-permissions';
import Geolocation, {
  type GeolocationResponse,
} from '@react-native-community/geolocation';
import { useLocationTracking } from '../hooks/useLocationTracking';

jest.mock('react-native-permissions', () => ({
  PERMISSIONS: {
    IOS: { LOCATION_WHEN_IN_USE: 'ios.permission.LOCATION_WHEN_IN_USE' },
    ANDROID: { ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION' },
  },
  RESULTS: {
    GRANTED: 'granted',
    DENIED: 'denied',
  },
  request: jest.fn(),
}));

jest.mock('@react-native-community/geolocation', () => ({
  getCurrentPosition: jest.fn(),
  watchPosition: jest.fn(),
  clearWatch: jest.fn(),
}));

const makePosition = (
  latitude: number,
  longitude: number,
): GeolocationResponse => ({
  coords: {
    latitude,
    longitude,
    altitude: null,
    accuracy: 5,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp: Date.now(),
});

function renderHook() {
  let latest!: ReturnType<typeof useLocationTracking>;
  function Harness() {
    latest = useLocationTracking();
    return null;
  }
  const renderer = ReactTestRenderer.create(React.createElement(Harness));
  return {
    get result() {
      return latest;
    },
    unmount: () => renderer.unmount(),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('deduplicates updates, follows map only when enabled, and clears watch on unmount', async () => {
  (request as jest.Mock).mockResolvedValue(RESULTS.GRANTED);

  let onInitialSuccess: ((pos: GeolocationResponse) => void) | undefined;
  let onWatchSuccess: ((pos: GeolocationResponse) => void) | undefined;

  (Geolocation.getCurrentPosition as jest.Mock).mockImplementation(cb => {
    onInitialSuccess = cb;
  });
  (Geolocation.watchPosition as jest.Mock).mockImplementation(cb => {
    onWatchSuccess = cb;
    return 0;
  });

  const animateToRegion = jest.fn();
  let hook!: ReturnType<typeof renderHook>;

  await act(async () => {
    hook = renderHook();
  });

  (hook.result.mapRef as { current: unknown }).current = { animateToRegion };

  expect(Geolocation.getCurrentPosition).toHaveBeenCalledTimes(1);
  expect(Geolocation.watchPosition).toHaveBeenCalledTimes(1);

  // Initial fix updates position and moves map
  act(() => {
    onInitialSuccess?.(makePosition(35.6619, 139.7041));
  });
  expect(hook.result.currentPosition).toEqual({
    latitude: 35.6619,
    longitude: 139.7041,
  });
  expect(animateToRegion).toHaveBeenCalledTimes(1);

  // Identical coordinates from watchPosition do not cause duplicate move/update
  act(() => {
    onWatchSuccess?.(makePosition(35.6619, 139.7041));
  });
  expect(animateToRegion).toHaveBeenCalledTimes(1);

  // Disable follow: position still updates, map does not move, watch does not restart
  act(() => {
    hook.result.setFollowUserLocation(false);
  });
  act(() => {
    onWatchSuccess?.(makePosition(35.6675, 139.7104));
  });
  expect(hook.result.currentPosition).toEqual({
    latitude: 35.6675,
    longitude: 139.7104,
  });
  expect(animateToRegion).toHaveBeenCalledTimes(1);
  expect(Geolocation.watchPosition).toHaveBeenCalledTimes(1);

  // Re-enable follow: map snaps to latest position without restarting watch
  act(() => {
    hook.result.setFollowUserLocation(true);
  });
  expect(animateToRegion).toHaveBeenCalledTimes(2);
  expect(animateToRegion).toHaveBeenLastCalledWith({
    latitude: 35.6675,
    longitude: 139.7104,
    latitudeDelta: 0.02,
    longitudeDelta: 0.02,
  });
  expect(Geolocation.watchPosition).toHaveBeenCalledTimes(1);

  // Unmount clears watchId === 0 properly
  act(() => {
    hook.unmount();
  });
  expect(Geolocation.clearWatch).toHaveBeenCalledWith(0);
});

test('alerts and does not start tracking when permission is denied', async () => {
  (request as jest.Mock).mockResolvedValue(RESULTS.DENIED);
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  let hook!: ReturnType<typeof renderHook>;
  await act(async () => {
    hook = renderHook();
  });

  expect(alertSpy).toHaveBeenCalledTimes(1);
  expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
  expect(Geolocation.watchPosition).not.toHaveBeenCalled();

  act(() => {
    hook.unmount();
  });
  alertSpy.mockRestore();
});
