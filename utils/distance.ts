import type { Coordinates } from '../hooks/useLocationTracking';

const EARTH_RADIUS_KM = 6371;
const DEG_TO_RAD = Math.PI / 180;

export function calculateDistanceKm(
  from: Coordinates,
  to: Coordinates,
): number {
  const dLat = (to.latitude - from.latitude) * DEG_TO_RAD;
  const dLon = (to.longitude - from.longitude) * DEG_TO_RAD;
  const fromLatRad = from.latitude * DEG_TO_RAD;
  const toLatRad = to.latitude * DEG_TO_RAD;

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLon = Math.sin(dLon / 2);
  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(fromLatRad) * Math.cos(toLatRad) * sinHalfLon * sinHalfLon;
  // Clamp against floating-point overshoot (> 1) on antipodal coordinates
  const clampedA = Math.min(1, Math.max(0, a));

  return (
    2 *
    EARTH_RADIUS_KM *
    Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA))
  );
}
