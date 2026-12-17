export interface InterpolatedPosition {
  coords: [number, number];
  headingDeg: number;
  segmentIndex: number;
}

function segmentLength(a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return Math.hypot(dx, dy);
}

function computeBearingDeg(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lon1 = toRad(a[0]);
  const lat1 = toRad(a[1]);
  const lon2 = toRad(b[0]);
  const lat2 = toRad(b[1]);
  const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function interpolateAlongWaypoints(
  waypoints: [number, number][],
  progress: number,
): InterpolatedPosition {
  if (waypoints.length === 0) {
    return { coords: [0, 0], headingDeg: 0, segmentIndex: 0 };
  }
  if (waypoints.length === 1) {
    return { coords: waypoints[0], headingDeg: 0, segmentIndex: 0 };
  }

  const clamped = Math.max(0, Math.min(1, progress));
  const lengths: number[] = [];
  let total = 0;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = segmentLength(waypoints[i], waypoints[i + 1]);
    lengths.push(len);
    total += len;
  }

  if (total === 0) {
    return { coords: waypoints[0], headingDeg: 0, segmentIndex: 0 };
  }

  const targetDist = clamped * total;
  let traversed = 0;

  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i];
    if (traversed + len >= targetDist || i === lengths.length - 1) {
      const localT = len === 0 ? 0 : Math.max(0, Math.min(1, (targetDist - traversed) / len));
      const start = waypoints[i];
      const end = waypoints[i + 1];
      const coords: [number, number] = [
        start[0] + (end[0] - start[0]) * localT,
        start[1] + (end[1] - start[1]) * localT,
      ];
      return {
        coords,
        headingDeg: Math.round(computeBearingDeg(start, end)),
        segmentIndex: i,
      };
    }
    traversed += len;
  }

  const lastIdx = waypoints.length - 1;
  return {
    coords: waypoints[lastIdx],
    headingDeg: Math.round(computeBearingDeg(waypoints[lastIdx - 1], waypoints[lastIdx])),
    segmentIndex: lastIdx - 1,
  };
}

export function splitRouteAtProgress(
  waypoints: [number, number][],
  progress: number,
): {
  completed: [number, number][];
  remaining: [number, number][];
  current: [number, number];
  headingDeg: number;
} {
  const { coords, headingDeg, segmentIndex } = interpolateAlongWaypoints(waypoints, progress);
  const completed: [number, number][] = [...waypoints.slice(0, segmentIndex + 1), coords];
  const remaining: [number, number][] = [coords, ...waypoints.slice(segmentIndex + 1)];
  return { completed, remaining, current: coords, headingDeg };
}

export function getMidpointOfRoute(waypoints: [number, number][]): [number, number] {
  return interpolateAlongWaypoints(waypoints, 0.5).coords;
}

export function formatCoordinates(coords: [number, number]): string {
  const [lng, lat] = coords;
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${latStr} ${lngStr}`;
}
