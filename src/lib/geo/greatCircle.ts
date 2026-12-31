const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Generates densified [longitude, latitude] coordinates along the spherical
 * great-circle path between two points so arcs hug MapLibre v5's 3D globe.
 */
export function buildGreatCircleArc(
  fromLngLat: [number, number],
  toLngLat: [number, number],
  segments = 32
): [number, number][] {
  const [lng1, lat1] = fromLngLat;
  const [lng2, lat2] = toLngLat;

  const phi1 = lat1 * DEG_TO_RAD;
  const lam1 = lng1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const lam2 = lng2 * DEG_TO_RAD;

  const x1 = Math.cos(phi1) * Math.cos(lam1);
  const y1 = Math.cos(phi1) * Math.sin(lam1);
  const z1 = Math.sin(phi1);

  const x2 = Math.cos(phi2) * Math.cos(lam2);
  const y2 = Math.cos(phi2) * Math.sin(lam2);
  const z2 = Math.sin(phi2);

  const dot = Math.min(1, Math.max(-1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);

  if (omega < 1e-6) {
    return [fromLngLat, toLngLat];
  }

  const sinOmega = Math.sin(omega);
  const points: [number, number][] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = Math.sin((1 - t) * omega) / sinOmega;
    const b = Math.sin(t * omega) / sinOmega;

    const x = a * x1 + b * x2;
    const y = a * y1 + b * y2;
    const z = a * z1 + b * z2;

    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * RAD_TO_DEG;
    const lng = Math.atan2(y, x) * RAD_TO_DEG;
    points.push([Number(lng.toFixed(5)), Number(lat.toFixed(5))]);
  }

  return points;
}
