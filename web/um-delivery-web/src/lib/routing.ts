/**
 * Routing service - calls backend /route endpoint (never exposes ORS key).
 */

import { API_BASE_URL } from './api';

export interface RouteResponse {
    success: boolean;
    geojson?: string;
    distanceMeters?: number;
    durationSeconds?: number;
    profile?: string;
    isFallback?: boolean;
    cacheHit?: boolean;
    error?: string;
}

export interface RouteCoordinates {
    coordinates: [number, number][];
}

export type RoutingProfile = 'driving-car' | 'cycling-regular' | 'foot-walking';

/**
 * Fetch route from backend.
 * @param startLat Start latitude
 * @param startLng Start longitude
 * @param endLat End latitude
 * @param endLng End longitude
 * @param profile Routing profile (default: driving-car)
 */
export async function fetchRoute(
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
    profile: RoutingProfile = 'driving-car'
): Promise<RouteResponse> {
    const params = new URLSearchParams({
        startLat: startLat.toString(),
        startLng: startLng.toString(),
        endLat: endLat.toString(),
        endLng: endLng.toString(),
        profile
    });

    try {
        const response = await fetch(`${API_BASE_URL}/route?${params}`);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Failed to fetch route:', error);
        return {
            success: false,
            error: 'Failed to connect to routing service'
        };
    }
}

/**
 * Parse GeoJSON string to coordinate array for Leaflet.
 */
export function parseRouteCoordinates(geojsonString: string): [number, number][] {
    try {
        const geojson = JSON.parse(geojsonString);

        if (geojson.type === 'LineString' && geojson.coordinates) {
            // Convert [lng, lat] to [lat, lng] for Leaflet
            return geojson.coordinates.map((coord: [number, number]) =>
                [coord[1], coord[0]] as [number, number]
            );
        }

        // Handle FeatureCollection (ORS returns this)
        if (geojson.features && geojson.features[0]?.geometry?.coordinates) {
            return geojson.features[0].geometry.coordinates.map((coord: [number, number]) =>
                [coord[1], coord[0]] as [number, number]
            );
        }

        console.warn('Unexpected GeoJSON format:', geojson);
        return [];
    } catch (error) {
        console.error('Failed to parse route GeoJSON:', error);
        return [];
    }
}

/**
 * Format distance for display.
 */
export function formatDistance(meters: number): string {
    if (meters >= 1000) {
        return `${(meters / 1000).toFixed(1)} km`;
    }
    return `${Math.round(meters)} m`;
}

/**
 * Format duration for display.
 */
export function formatDuration(seconds: number): string {
    if (seconds >= 3600) {
        const hours = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        return `${hours}h ${mins}m`;
    }
    if (seconds >= 60) {
        return `${Math.floor(seconds / 60)} min`;
    }
    return `${Math.round(seconds)} sec`;
}

// Simple session cache to prevent duplicate requests
const routeCache = new Map<string, RouteResponse>();

function getCacheKey(startLat: number, startLng: number, endLat: number, endLng: number, profile: string): string {
    // Round to 4 decimals to match backend
    const round = (n: number) => Math.round(n * 10000) / 10000;
    return `${profile}|${round(startLat)}|${round(startLng)}|${round(endLat)}|${round(endLng)}`;
}

/**
 * Fetch route with frontend session caching.
 */
export async function fetchRouteCached(
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
    profile: RoutingProfile = 'driving-car'
): Promise<RouteResponse> {
    const key = getCacheKey(startLat, startLng, endLat, endLng, profile);

    if (routeCache.has(key)) {
        const cached = routeCache.get(key)!;
        return { ...cached, cacheHit: true };
    }

    const response = await fetchRoute(startLat, startLng, endLat, endLng, profile);

    if (response.success) {
        routeCache.set(key, response);
    }

    return response;
}

/**
 * Clear frontend route cache.
 */
export function clearRouteCache(): void {
    routeCache.clear();
}
