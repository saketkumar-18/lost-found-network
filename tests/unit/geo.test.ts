import { describe, it, expect } from 'vitest';
import { haversineKm, approxCoordinates, boundingBox, isValidCoordinate } from '@/lib/geo';

describe('geo utilities', () => {
  it('computes haversine distance between Shimla and Solan ~35km apart', () => {
    const d = haversineKm(31.1048, 77.1734, 30.9, 77.0978);
    expect(d).toBeGreaterThan(20);
    expect(d).toBeLessThan(30);
  });

  it('rounds coordinates to ~1km precision', () => {
    const p = approxCoordinates(31.1048123, 77.1734123);
    expect(p.lat).toBe(31.1);
    expect(p.lng).toBe(77.17);
  });

  it('bounding box contains center and respects radius', () => {
    const box = boundingBox(31.1, 77.17, 5);
    expect(box.minLat).toBeLessThan(31.1);
    expect(box.maxLat).toBeGreaterThan(31.1);
    expect(box.minLng).toBeLessThan(77.17);
    expect(box.maxLng).toBeGreaterThan(77.17);
    expect(box.maxLat - box.minLat).toBeCloseTo(0.09, 1);
  });

  it('validates coordinate ranges', () => {
    expect(isValidCoordinate(31.1, 77.17)).toBe(true);
    expect(isValidCoordinate(91, 77)).toBe(false);
    expect(isValidCoordinate(0, 181)).toBe(false);
    expect(isValidCoordinate(NaN, 0)).toBe(false);
  });
});
