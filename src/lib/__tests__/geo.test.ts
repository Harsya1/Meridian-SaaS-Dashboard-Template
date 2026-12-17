import { describe, it, expect } from 'vitest';
import {
  formatCoordinates,
  getMidpointOfRoute,
  interpolateAlongWaypoints,
  splitRouteAtProgress,
} from '../geo';

describe('maritime geo interpolation helpers', () => {
  const sampleRoute: [number, number][] = [
    [100, 0],
    [80, 10],
    [60, 20],
  ];

  it('interpolates vessel position and bearing along multi-waypoint sea lanes', () => {
    const start = interpolateAlongWaypoints(sampleRoute, 0);
    expect(start.coords[0]).toBeCloseTo(100, 3);
    expect(start.coords[1]).toBeCloseTo(0, 3);

    const mid = interpolateAlongWaypoints(sampleRoute, 0.5);
    expect(mid.coords[0]).toBeCloseTo(80, 2);
    expect(mid.coords[1]).toBeCloseTo(10, 2);
    expect(mid.headingDeg).toBeGreaterThan(250);
    expect(mid.headingDeg).toBeLessThan(330);

    const end = interpolateAlongWaypoints(sampleRoute, 1);
    expect(end.coords[0]).toBeCloseTo(60, 3);
    expect(end.coords[1]).toBeCloseTo(20, 3);
  });

  it('splits route cleanly into completed and remaining GeoJSON coordinate arrays', () => {
    const { completed, remaining, current } = splitRouteAtProgress(sampleRoute, 0.25);
    expect(completed[0]).toEqual([100, 0]);
    expect(completed[completed.length - 1][0]).toBeCloseTo(current[0], 4);
    expect(remaining[0][0]).toBeCloseTo(current[0], 4);
    expect(remaining[remaining.length - 1]).toEqual([60, 20]);
  });

  it('computes midpoint of remaining leg and formats maritime coordinates with cardinal suffixes', () => {
    const mid = getMidpointOfRoute(sampleRoute);
    expect(mid[0]).toBeCloseTo(80, 2);
    expect(mid[1]).toBeCloseTo(10, 2);

    expect(formatCoordinates([62.18, 11.42])).toBe('11.42°N 62.18°E');
    expect(formatCoordinates([-5.6, -6.11])).toBe('6.11°S 5.60°W');
  });
});
