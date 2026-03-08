import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import Animated, {
    Easing,
    FadeIn,
    useAnimatedProps,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { THEME } from '../../src/constants/Theme';
import { VergeHeader } from '../../src/components/VergeHeader';
import { VergeAlert } from '../../src/components/VergeAlert';
import { MAP_NODES, MapNode } from '../../src/constants/map-data';
import { useRouting } from '../../src/hooks/use-routing';
import { useUserLocation } from '../../src/hooks/use-user-location';

const mapImage = require('../../assets/mapbg.jpeg');

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Icon mapping for each destination
const DEST_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
    DEST_Hardware: 'hardware-chip-outline',
    DEST_RoyalCafe: 'cafe-outline',
    DEST_Hackathon: 'code-slash-outline',
    DEST_Inventorise: 'cube-outline',
    DEST_GirlsStay: 'home-outline',
    DEST_BunnyKitchen: 'restaurant-outline',
    DEST_BoysStay: 'bed-outline',
    DEST_Registration: 'document-text-outline',
};

export default function MapsScreen() {
    const router = useRouter();
    const { height: screenHeight } = useWindowDimensions();

    const [selectedDestination, setSelectedDestination] = useState<MapNode | null>(null);
    const [route, setRoute] = useState<string[] | null>(null);
    const { findShortestPath } = useRouting();
    const { svgCoords: userLocation, errorMsg, permissionDenied, locationReady } =
        useUserLocation();

    const [alertVisible, setAlertVisible] = useState(false);
    const [alertTitle, setAlertTitle] = useState('');
    const [alertMessage, setAlertMessage] = useState('');
    const [isMounted, setIsMounted] = useState(false);
    const [modalShown, setModalShown] = useState(false);
    const [layoutWidth, setLayoutWidth] = useState<number>(0);
    const [layoutHeight, setLayoutHeight] = useState<number>(0);

    const selectedDestRef = useRef<MapNode | null>(null);
    selectedDestRef.current = selectedDestination;

    useEffect(() => {
        setIsMounted(true);
        return () => setIsMounted(false);
    }, []);

    // Off-campus / permission alert
    useEffect(() => {
        if (isMounted && locationReady && userLocation === null && !modalShown) {
            const title = permissionDenied ? 'Location Access Denied' : 'Off Campus';
            const message = permissionDenied
                ? 'Enable location permissions in Settings to use navigation.'
                : 'You appear to be outside the campus area. Navigation may be limited.';
            setAlertTitle(title);
            setAlertMessage(message);
            setAlertVisible(true);
            setModalShown(true);
        } else if (isMounted && userLocation !== null) {
            setModalShown(false);
        }
    }, [userLocation, modalShown, isMounted, locationReady, permissionDenied]);

    // Pulsing user-location dot
    const pulse = useSharedValue(1);
    useEffect(() => {
        pulse.value = withRepeat(
            withTiming(1.6, { duration: 900, easing: Easing.inOut(Easing.ease) }),
            -1,
            true
        );
    }, [pulse]);
    const animatedProps = useAnimatedProps(() => ({ r: 9 * pulse.value }));

    // Nearest node finder
    const findNearestNode = (coords: { x: number; y: number }): MapNode | null => {
        let closest: MapNode | null = null;
        let minDist = Infinity;
        MAP_NODES.forEach(node => {
            const d = Math.hypot(node.x - coords.x, node.y - coords.y);
            if (d < minDist) { minDist = d; closest = node; }
        });
        return closest;
    };

    // Live route recalculation
    useEffect(() => {
        if (!userLocation || !selectedDestRef.current) return;
        const startNode = findNearestNode(userLocation);
        if (!startNode) return;
        setRoute(findShortestPath(startNode.id, selectedDestRef.current.id));
    }, [userLocation, findShortestPath]);

    const handleDestinationSelect = (dest: MapNode) => {
        if (!userLocation) {
            setSelectedDestination(dest);
            setRoute(null);
            return;
        }
        const startNode = findNearestNode(userLocation);
        if (startNode) {
            setSelectedDestination(dest);
            setRoute(findShortestPath(startNode.id, dest.id));
        }
    };

    const handleClearRoute = () => {
        setSelectedDestination(null);
        setRoute(null);
    };

    const destinations = useMemo(
        () => MAP_NODES.filter(node => node.type === 'destination'),
        []
    );

    // SVG scale / offset
    const INTRINSIC_W = 1472;
    const INTRINSIC_H = 704;

    const { scale, offsetX, offsetY, renderedW, renderedH } = useMemo(() => {
        if (layoutWidth === 0 || layoutHeight === 0) {
            return { scale: 1, offsetX: 0, offsetY: 0, renderedW: INTRINSIC_W, renderedH: INTRINSIC_H };
        }
        const s = Math.min(layoutWidth / INTRINSIC_W, layoutHeight / INTRINSIC_H);
        const w = INTRINSIC_W * s;
        const h = INTRINSIC_H * s;
        return {
            scale: s,
            offsetX: (layoutWidth - w) / 2,
            offsetY: (layoutHeight - h) / 2,
            renderedW: w,
            renderedH: h,
        };
    }, [layoutWidth, layoutHeight]);

    const toSvgX = (x: number) => x * scale;
    const toSvgY = (y: number) => y * scale;

    // GPS status badge
    const gpsActive = locationReady && userLocation !== null;
    const gpsLabel = !locationReady ? 'ACQUIRING' : gpsActive ? 'GPS LIVE' : 'NO SIGNAL';
    const gpsColor = !locationReady ? THEME.colors.textMuted : gpsActive ? THEME.colors.success : THEME.colors.danger;

    // ── Destination grid card ─────────────────────────────────────────────────
    const renderDestCard = ({ item }: { item: MapNode }) => {
        const isSelected = selectedDestination?.id === item.id;
        const icon = DEST_ICONS[item.id] ?? 'location-outline';
        return (
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleDestinationSelect(item)}
                style={[styles.destCard, isSelected && styles.destCardSelected]}
            >
                <View style={[styles.destIconBox, isSelected && styles.destIconBoxSelected]}>
                    <Ionicons name={icon} size={18} color={isSelected ? '#000' : THEME.colors.textMuted} />
                </View>
                <Text
                    style={[styles.destCardText, isSelected && styles.destCardTextSelected]}
                    numberOfLines={2}
                >
                    {item.name}
                </Text>
                {isSelected && (
                    <View style={styles.destActiveIndicator} />
                )}
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView edges={['top']} style={styles.container}>
            <LinearGradient
                colors={[THEME.colors.bg, '#0A0A0A', THEME.colors.bg]}
                style={StyleSheet.absoluteFill}
            />

            {/* Header with GPS status badge */}
            <VergeHeader
                title="MAPS"
                onBack={() => router.back()}
                rightElement={
                    <Animated.View entering={FadeIn.duration(600)} style={[styles.gpsBadge, { borderColor: gpsColor }]}>
                        <View style={[styles.gpsDot, { backgroundColor: gpsColor }]} />
                        <Text style={[styles.gpsLabel, { color: gpsColor }]}>{gpsLabel}</Text>
                    </Animated.View>
                }
            />

            {/* ── Map area ── */}
            <View
                style={styles.mapContainer}
                onLayout={(e) => {
                    setLayoutWidth(e.nativeEvent.layout.width);
                    setLayoutHeight(e.nativeEvent.layout.height);
                }}
            >
                {/* Map image */}
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Image
                        source={mapImage}
                        style={{ width: renderedW, height: renderedH }}
                        resizeMode="contain"
                    />

                    {layoutWidth > 0 && (
                        <Svg
                            height={renderedH}
                            width={renderedW}
                            style={{ position: 'absolute', top: offsetY, left: offsetX }}
                        >
                            {MAP_NODES.map(node => (
                                <Circle
                                    key={node.id}
                                    cx={toSvgX(node.x)}
                                    cy={toSvgY(node.y)}
                                    r={node.type === 'destination' ? 7 : node.type === 'checkpoint' ? 5 : 3}
                                    fill={
                                        selectedDestination?.id === node.id
                                            ? '#FFD700'
                                            : node.type === 'destination'
                                                ? '#FF6347'
                                                : node.type === 'checkpoint'
                                                    ? '#32CD32'
                                                    : 'transparent'
                                    }
                                    stroke={node.type === 'point' ? 'transparent' : '#FFF'}
                                    strokeWidth={selectedDestination?.id === node.id ? 2.5 : 1}
                                />
                            ))}

                            {route && (
                                <Polyline
                                    points={route
                                        .map(id => {
                                            const n = MAP_NODES.find(nd => nd.id === id);
                                            if (!n) return '';
                                            return `${toSvgX(n.x)},${toSvgY(n.y)}`;
                                        })
                                        .join(' ')}
                                    fill="none"
                                    stroke="#A855F7"
                                    strokeWidth="4"
                                />
                            )}

                            {userLocation && (
                                <AnimatedCircle
                                    cx={toSvgX(userLocation.x)}
                                    cy={toSvgY(userLocation.y)}
                                    fill="rgba(0, 150, 255, 0.85)"
                                    stroke="#FFFFFF"
                                    strokeWidth={2.5}
                                    animatedProps={animatedProps}
                                />
                            )}
                        </Svg>
                    )}
                </View>

                {/* Error banner */}
                {errorMsg && (
                    <View style={styles.errorBanner}>
                        <Ionicons name="warning-outline" size={14} color="#fff" style={{ marginRight: 6 }} />
                        <Text style={styles.errorText}>{errorMsg}</Text>
                    </View>
                )}

                {/* Active route card */}
                {selectedDestination && (
                    <Animated.View entering={FadeIn.duration(300)} style={styles.routeCard}>
                        <View style={styles.routeCardLeft}>
                            <Ionicons name="navigate" size={16} color={THEME.colors.accent} />
                            <View style={{ marginLeft: 10, flex: 1 }}>
                                <Text style={styles.routeCardTitle} numberOfLines={1}>
                                    {selectedDestination.name}
                                </Text>
                                <Text style={styles.routeCardSub}>
                                    {!userLocation
                                        ? 'Waiting for GPS…'
                                        : route
                                            ? `${route.length - 1} waypoints along route`
                                            : 'No path found'}
                                </Text>
                            </View>
                        </View>
                        <TouchableOpacity onPress={handleClearRoute} style={styles.routeCardClose}>
                            <Ionicons name="close" size={16} color={THEME.colors.textMuted} />
                        </TouchableOpacity>
                    </Animated.View>
                )}
            </View>

            {/* ── Destination grid ── */}
            <View style={styles.gridSection}>
                <View style={styles.gridHeader}>
                    <Text style={styles.gridTitle}>DESTINATIONS</Text>
                    {selectedDestination && (
                        <TouchableOpacity onPress={handleClearRoute}>
                            <Text style={styles.clearAll}>CLEAR</Text>
                        </TouchableOpacity>
                    )}
                </View>

                <FlatList
                    data={destinations}
                    keyExtractor={item => item.id}
                    renderItem={renderDestCard}
                    numColumns={2}
                    columnWrapperStyle={styles.gridRow}
                    contentContainerStyle={styles.gridContent}
                    showsVerticalScrollIndicator={false}
                />
            </View>

            <VergeAlert
                visible={alertVisible}
                title={alertTitle}
                message={alertMessage}
                onClose={() => setAlertVisible(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.bg,
    },

    // GPS badge
    gpsBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
        backgroundColor: 'rgba(255,255,255,0.04)',
        gap: 5,
    },
    gpsDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    gpsLabel: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 1,
    },

    // Map
    mapContainer: {
        flex: 1,
        backgroundColor: '#000',
        borderRadius: 20,
        marginHorizontal: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },

    // Error banner
    errorBanner: {
        position: 'absolute',
        top: 10,
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(220, 40, 40, 0.92)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        zIndex: 100,
    },
    errorText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 12,
    },

    // Active route card (floating inside map)
    routeCard: {
        position: 'absolute',
        bottom: 10,
        left: 10,
        right: 10,
        backgroundColor: 'rgba(12, 12, 12, 0.96)',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 107, 0, 0.25)',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 12,
        shadowColor: THEME.colors.accent,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },
    routeCardLeft: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    routeCardTitle: {
        color: THEME.colors.text,
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
    routeCardSub: {
        color: THEME.colors.textMuted,
        fontSize: 11,
        marginTop: 2,
    },
    routeCardClose: {
        padding: 6,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.06)',
        marginLeft: 8,
    },

    // Grid section
    gridSection: {
        paddingTop: 10,
        paddingBottom: 8,
    },
    gridHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        marginBottom: 8,
    },
    gridTitle: {
        fontSize: 10,
        fontWeight: '800',
        color: THEME.colors.textMuted,
        letterSpacing: 2,
    },
    clearAll: {
        fontSize: 10,
        fontWeight: '800',
        color: THEME.colors.accent,
        letterSpacing: 1.5,
    },
    gridContent: {
        paddingHorizontal: 12,
        paddingBottom: 6,
    },
    gridRow: {
        gap: 8,
        marginBottom: 8,
    },

    // Destination card
    destCard: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: THEME.colors.cardBg,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 10,
        position: 'relative',
        overflow: 'hidden',
    },
    destCardSelected: {
        backgroundColor: 'rgba(255, 107, 0, 0.1)',
        borderColor: THEME.colors.accent,
    },
    destIconBox: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: 'rgba(255,255,255,0.06)',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    destIconBoxSelected: {
        backgroundColor: THEME.colors.accent,
    },
    destCardText: {
        flex: 1,
        fontSize: 11,
        fontWeight: '600',
        color: THEME.colors.textSecondary,
        lineHeight: 15,
    },
    destCardTextSelected: {
        color: THEME.colors.text,
        fontWeight: '700',
    },
    destActiveIndicator: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 3,
        backgroundColor: THEME.colors.accent,
        borderRadius: 3,
    },
});
