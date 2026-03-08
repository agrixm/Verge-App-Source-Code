/**
 * geo-converter.ts
 *
 * Converts GPS latitude/longitude to SVG pixel coordinates for mapbg.jpeg (1472 × 704 px).
 *
 * GPS Bounds (corners of the rendered map image, north-up):
 *   NW (top-left)     : 28.920096888990226 N, 77.12755221887541 E  →  svg (0,    0   )
 *   SE (bottom-right) : 28.917799304592037 N, 77.13308239671412 E  →  svg (1472, 704 )
 *
 * Geo Centre: 28.918934256032912 N, 77.13046853540138 E  →  svg ≈ (776, 356)
 *
 * This is a simple linear (equirectangular) projection. At this scale
 * (<1 km) the error is well under 1 metre, which is acceptable.
 */

// ─── Map image dimensions ───────────────────────────────────────────────────
export const MAP_WIDTH = 1472;
export const MAP_HEIGHT = 704;

// ─── GPS corner anchors ──────────────────────────────────────────────────────
const LAT_TOP = 28.920096888990226;   // north edge  → y = 0
const LAT_BOTTOM = 28.917799304592037;   // south edge  → y = MAP_HEIGHT
const LON_LEFT = 77.12755221887541;    // west edge   → x = 0
const LON_RIGHT = 77.13308239671412;    // east edge   → x = MAP_WIDTH

const LAT_RANGE = LAT_TOP - LAT_BOTTOM;   // ≈ 0.002298°
const LON_RANGE = LON_RIGHT - LON_LEFT;   // ≈ 0.005530°

// ─── Campus geofence ─────────────────────────────────────────────────────────
const MARGIN_DEG = 0.0005;

// ─── Haversine (for movement threshold calculation in use-user-location) ──────
export function haversineDistance(
    lat1: number, lon1: number,
    lat2: number, lon2: number
): number {
    const R = 6371e3;
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── On-campus check ─────────────────────────────────────────────────────────
export function isInsideCampus(current: { latitude: number; longitude: number }): boolean {
    return (
        current.latitude >= LAT_BOTTOM - MARGIN_DEG &&
        current.latitude <= LAT_TOP + MARGIN_DEG &&
        current.longitude >= LON_LEFT - MARGIN_DEG &&
        current.longitude <= LON_RIGHT + MARGIN_DEG
    );
}

// ─── GPS → SVG converter ─────────────────────────────────────────────────────
/**
 * Converts a GPS coordinate to SVG pixel coordinates.
 * Always returns a coordinate (clamped to map bounds) + an `onCampus` flag.
 */
export function latLonToSvgCoords(currentGps: { latitude: number; longitude: number }): {
    x: number;
    y: number;
    onCampus: boolean;
} {
    const onCampus = isInsideCampus(currentGps);

    // Linear equirectangular projection
    let x = ((currentGps.longitude - LON_LEFT) / LON_RANGE) * MAP_WIDTH;
    let y = ((LAT_TOP - currentGps.latitude) / LAT_RANGE) * MAP_HEIGHT;

    // Clamp so the dot stays visible even when slightly off-map
    x = Math.max(5, Math.min(MAP_WIDTH - 5, x));
    y = Math.max(5, Math.min(MAP_HEIGHT - 5, y));

    return { x, y, onCampus };
}
