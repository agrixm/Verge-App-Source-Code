import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
    StyleSheet, 
    TouchableOpacity,
    InteractionManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { authService } from '../../src/services/auth';
import { THEME } from '../../src/constants/Theme';
import { VergeHeader } from '../../src/components/VergeHeader';
import QRCode from 'react-native-qrcode-svg';
import { apiHelper } from '../../src/services/api';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL;

interface Ticket {
    day: string;
    status: 'paid' | 'pending' | 'failed' | string;
    passQr?: string;
    createdAt?: string;
    price?: number;
}

const DAY_META: Record<string, { title: string; subtitle: string; date: string; accent: string; icon: string }> = {
    day1: { title: 'DAY 02 PASS', subtitle: 'BOLLYWOOD NIGHT', date: 'MARCH 15, 2026', accent: '#8E2DE2', icon: 'star' },
    day2: { title: 'DAY 01 PASS', subtitle: 'THE LOVE NIGHT', date: 'MARCH 14, 2026', accent: '#FF6B00', icon: 'musical-notes' },
    both: { title: 'COMBO PASS', subtitle: 'FULL FESTIVAL ACCESS', date: 'MAR 14 – 15, 2026', accent: '#00F260', icon: 'flame' },
};

export default function MyTickets() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const fetchTickets = async () => {
        try {
            const backendUser = await authService.getBackendUser();
            if (!backendUser?._id) {
                setLoading(false);
                return;
            }

            const response = await apiHelper.fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/tickets/my?userId=${backendUser._id}`);

            if (response.ok) {
                const result = await response.json();
                const fetched = Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []);
                setTickets(fetched);
                if (fetched.length === 0) setErrorMsg('No tickets found.');
            } else {
                const text = await response.text();
                try {
                    const errJson = JSON.parse(text);
                    setErrorMsg(errJson.message || 'No tickets found.');
                } catch {
                    setErrorMsg('Uplink error.');
                }
                setTickets([]);
            }
        } catch {
            if (__DEV__) console.error('Fetch tickets error');
            setErrorMsg('Network offline.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        const task = InteractionManager.runAfterInteractions(() => {
            fetchTickets();
        });
        return () => task.cancel();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchTickets();
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator color={THEME.colors.accent} size="large" />
                <Text style={styles.loadingText}>LOADING...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView edges={['top']} style={styles.container}>
            <LinearGradient
                colors={[THEME.colors.bg, '#0A0A0A', THEME.colors.bg]}
                style={StyleSheet.absoluteFill}
            />

            <VergeHeader title="MY PASSES" onBack={() => router.back()} />

            <ScrollView
                style={styles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={THEME.colors.accent}
                        progressBackgroundColor={THEME.colors.surface}
                    />
                }
            >
                {tickets.length > 0 ? (
                    <View style={styles.briefingContainer}>
                        {tickets.map((t, idx) => {
                            const meta = DAY_META[t.day] || DAY_META.day1;
                            const accentColor = meta.accent;

                            return (
                                <View key={`${t.passQr}_${t.day}_${idx}`} style={styles.mainCard}>
                                    {/* Header */}
                                    <View style={styles.cardSection}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                                            <View style={[styles.iconBox, { backgroundColor: `${accentColor}15`, borderColor: `${accentColor}40` }]}>
                                                <Ionicons name={meta.icon as any} size={16} color={accentColor} />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={[styles.label, { color: accentColor, marginBottom: 0 }]}>{meta.title}</Text>
                                            </View>
                                        </View>
                                        <Text style={styles.hostelName}>{meta.subtitle}</Text>
                                    </View>

                                    <View style={styles.divider} />

                                    {/* Stats */}
                                    <View style={styles.statsRow}>
                                        <View style={styles.statItem}>
                                            <Text style={styles.statLabel}>DATE</Text>
                                            <Text style={styles.statValue}>{meta.date}</Text>
                                        </View>
                                    </View>

                                    {/* QR Section */}
                                    <View style={styles.qrBriefing}>
                                        <Text style={styles.qrLabel}>ENTRY TOKEN</Text>
                                        <Text style={styles.qrSubLabel}>Present at gate for verification</Text>

                                        <View style={styles.qrFrame}>
                                            <View style={styles.qrInnerFrame}>
                                                {t.passQr ? (
                                                    <QRCode
                                                        value={t.passQr}
                                                        size={180}
                                                        backgroundColor="#FFF"
                                                        color="#000"
                                                    />
                                                ) : (
                                                    <ActivityIndicator color={THEME.colors.accent} />
                                                )}
                                            </View>
                                            <View style={[styles.corner, styles.topLeft, { borderColor: accentColor }]} />
                                            <View style={[styles.corner, styles.topRight, { borderColor: accentColor }]} />
                                            <View style={[styles.corner, styles.bottomLeft, { borderColor: accentColor }]} />
                                            <View style={[styles.corner, styles.bottomRight, { borderColor: accentColor }]} />
                                        </View>
                                    </View>

                                    {t.createdAt && (
                                        <View style={styles.logFooter}>
                                            <Ionicons name="time-outline" size={12} color={THEME.colors.textMuted} />
                                            <Text style={styles.logText}>
                                                BOOKED: {new Date(t.createdAt).toLocaleString().toUpperCase()}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                            );
                        })}
                    </View>
                ) : (
                    <View style={styles.emptyContainer}>
                        <View style={styles.emptyIconBox}>
                            <Ionicons name="ticket-outline" size={48} color={THEME.colors.borderLight} />
                        </View>
                        <Text style={styles.emptyTitle}>NO PASSES FOUND</Text>
                        <Text style={styles.emptyDesc}>
                            {errorMsg || 'You have no active concert passes. Book a ticket to get your digital entry pass.'}
                        </Text>
                        <TouchableOpacity
                            onPress={() => router.push('/(tabs)/tickets' as any)}
                            style={styles.exploreButton}
                        >
                            <Text style={styles.exploreButtonText}>BOOK TICKETS</Text>
                            <Ionicons name="arrow-forward" size={16} color="#000" />
                        </TouchableOpacity>
                    </View>
                )}
                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg },
    loadingContainer: { flex: 1, backgroundColor: THEME.colors.bg, justifyContent: 'center', alignItems: 'center', gap: 16 },
    loadingText: { color: THEME.colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 2 },
    content: { flex: 1, padding: 20 },
    briefingContainer: { gap: 20, paddingBottom: 40 },
    mainCard: {
        backgroundColor: THEME.colors.cardBg,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        overflow: 'hidden',
    },
    cardSection: { padding: 20 },
    iconBox: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
    statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
    statusPillText: { color: '#000', fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
    label: { fontSize: 9, fontWeight: '800', color: THEME.colors.textMuted, letterSpacing: 1.5, marginBottom: 8 },
    hostelName: { fontSize: 20, fontWeight: '900', color: THEME.colors.text, letterSpacing: 0.5 },
    divider: { height: 1, backgroundColor: THEME.colors.border, marginHorizontal: 20 },
    statsRow: { flexDirection: 'row', backgroundColor: THEME.colors.surface, borderTopWidth: 1, borderTopColor: THEME.colors.border },
    statItem: { flex: 1, padding: 16, alignItems: 'center' },
    statLabel: { fontSize: 8, fontWeight: '800', color: THEME.colors.textMuted, letterSpacing: 1, marginBottom: 4 },
    statValue: { fontSize: 12, fontWeight: '900', color: THEME.colors.text },
    verticalDivider: { width: 1, backgroundColor: THEME.colors.border },
    qrBriefing: { alignItems: 'center', backgroundColor: THEME.colors.cardBg, padding: 24, borderRadius: 16, borderWidth: 1, borderColor: THEME.colors.border },
    qrLabel: { fontSize: 12, fontWeight: '900', color: THEME.colors.text, letterSpacing: 2 },
    qrSubLabel: { fontSize: 9, color: THEME.colors.textMuted, marginTop: 4, marginBottom: 24, fontWeight: '700', textTransform: 'uppercase' },
    qrFrame: { padding: 12, position: 'relative' },
    qrInnerFrame: { backgroundColor: '#FFF', padding: 12, borderRadius: 8 },
    corner: { position: 'absolute', width: 20, height: 20 },
    topLeft: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 },
    topRight: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 },
    bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 },
    bottomRight: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 },
    logFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
    logText: { fontSize: 8, color: THEME.colors.textMuted, fontWeight: '700', letterSpacing: 0.5 },
    emptyContainer: { alignItems: 'center', marginTop: 60, paddingHorizontal: 40 },
    emptyIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: THEME.colors.cardBg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 24 },
    emptyTitle: { color: THEME.colors.text, fontSize: 16, fontWeight: '900', letterSpacing: 1, marginBottom: 12 },
    emptyDesc: { color: THEME.colors.textMuted, textAlign: 'center', fontSize: 12, lineHeight: 18, fontWeight: '600', marginBottom: 32 },
    exploreButton: { backgroundColor: THEME.colors.accent, paddingVertical: 16, paddingHorizontal: 24, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
    exploreButtonText: { color: '#000', fontSize: 12, fontWeight: '900', letterSpacing: 1 },
});
