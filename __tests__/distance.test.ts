import { calculateDistanceKm } from '../src/utils/distance';

describe('calculateDistanceKm', () => {
  test('returns 0 for identical coordinates', () => {
    const shibuya = { latitude: 35.6619, longitude: 139.7041 };
    expect(calculateDistanceKm(shibuya, shibuya)).toBe(0);
  });

  test('calculates spherical distance between Tokyo stations accurately', () => {
    const shibuya = { latitude: 35.6619, longitude: 139.7041 };
    const harajuku = { latitude: 35.6675, longitude: 139.7104 };
    const tokyoTower = { latitude: 35.6586, longitude: 139.7454 };

    expect(calculateDistanceKm(shibuya, harajuku)).toBeCloseTo(0.844, 2);
    expect(calculateDistanceKm(shibuya, tokyoTower)).toBeCloseTo(3.75, 2);
  });

  test('is symmetric and handles long-distance and antipodal points', () => {
    const tokyo = { latitude: 35.6762, longitude: 139.6503 };
    const osaka = { latitude: 34.6937, longitude: 135.5023 };

    const d1 = calculateDistanceKm(tokyo, osaka);
    const d2 = calculateDistanceKm(osaka, tokyo);
    expect(d1).toBeCloseTo(d2, 10);
    expect(d1).toBeCloseTo(392.44, 2);

    const antipodal = calculateDistanceKm(
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 180 },
    );
    expect(antipodal).toBeCloseTo(Math.PI * 6371, 2);
  });
});
