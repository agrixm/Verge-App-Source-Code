import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { haversineDistance, latLonToSvgCoords } from '../utils/geo-converter';

// Minimum movement (metres) before we re-process GPS — keeps UI smooth
// without flooding on stationary noise. OS already filters via distanceInterval.
const MOVEMENT_THRESHOLD = 2; // metres

export const useUserLocation = () => {
    const [location, setLocation] = useState<Location.LocationObject | null>(null);
    const [svgCoords, setSvgCoords] = useState<{ x: number; y: number } | null>(null);
    const [onCampus, setOnCampus] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [locationReady, setLocationReady] = useState(false);

    const lastLocationRef = useRef<Location.LocationObject | null>(null);

    useEffect(() => {
        let subscription: Location.LocationSubscription | null = null;

        const startTracking = async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();

            if (status !== 'granted') {
                setErrorMsg('Location permission denied. Enable it in Settings to use navigation.');
                setPermissionDenied(true);
                setLocationReady(true);
                return;
            }

            subscription = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.BestForNavigation,
                    timeInterval: 1000,   // update at most once per second
                    distanceInterval: 1,  // OS only fires callback when moved ≥1 m
                },
                (newLocation) => {
                    // Skip micro-movements due to GPS noise
                    if (lastLocationRef.current) {
                        const moved = haversineDistance(
                            lastLocationRef.current.coords.latitude,
                            lastLocationRef.current.coords.longitude,
                            newLocation.coords.latitude,
                            newLocation.coords.longitude
                        );
                        if (moved < MOVEMENT_THRESHOLD) return;
                    }

                    lastLocationRef.current = newLocation;

                    const result = latLonToSvgCoords(newLocation.coords);
                    setSvgCoords({ x: result.x, y: result.y });
                    setOnCampus(result.onCampus);
                    setLocation(newLocation);
                    setLocationReady(true);

                    if (!result.onCampus) {
                        setErrorMsg('You appear to be outside the campus area.');
                    } else {
                        setErrorMsg(null);
                    }
                }
            );
        };

        startTracking();

        return () => {
            subscription?.remove();
        };
    }, []);

    return { location, svgCoords, onCampus, errorMsg, permissionDenied, locationReady };
};
