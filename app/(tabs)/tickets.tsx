import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import Animated, {
  FadeInDown,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '@/constants/Theme';
import { VergeHeader } from '@/components/VergeHeader';
import { VergeLoader } from '@/components/VergeLoader';
import { VergeAlert } from '@/components/VergeAlert';
import { authService } from '../../src/services/auth';
import { apiHelper } from '../../src/services/api';

const TICKET_DATA = [
  {
    id: 'day1',
    title: 'DAY 02 PASS',
    subtitle: 'BOLLYWOOD NIGHT',
    date: 'MARCH 15, 2026',
    price: 499,
    description: 'Single entry for the Bollywood Night concert.',
    icon: 'star',
    accent: '#8E2DE2',
    tag: 'TRENDING',
  },
  {
    id: 'day2',
    title: 'DAY 01 PASS',
    subtitle: 'THE LOVE NIGHT',
    date: 'MARCH 14, 2026',
    price: 599,
    description: 'Single entry for the Love Night concert.',
    icon: 'musical-notes',
    accent: '#FF6B00',
    tag: 'SELLING FAST',
  },
  {
    id: 'combo',
    title: 'COMBO PASS',
    subtitle: 'FULL FESTIVAL ACCESS',
    date: 'MAR 14 - 15, 2026',
    price: 999,
    description: 'Access to both concert nights at a discounted price.',
    icon: 'flame',
    accent: '#00F260',
    featured: true,
    tag: 'BEST VALUE',
    savings: 'SAVE ₹100',
  },
];

const GlowingBorder = ({ color, isActive }: { color: string; isActive: boolean }) => {
  const glowOpacity = useSharedValue(0.3);

  useEffect(() => {
    if (isActive) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(0.8, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: 1500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }
  }, [isActive]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  if (!isActive) return null;

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFillObject,
        {
          borderRadius: 20,
          borderWidth: 2,
          borderColor: color,
        },
        animatedStyle,
      ]}
      pointerEvents="none"
    />
  );
};

const TicketItem = React.memo(({ item, index, onPress, isBooked }: { item: any; index: number; onPress: (ticket: any) => void; isBooked: boolean }) => {
  const accentColor = item.accent;

  return (
    <Animated.View
      entering={FadeInDown.duration(600).delay(index * 150).springify().damping(14)}
      style={[styles.ticketWrapper]}
    >
      <Pressable
        onPress={() => onPress(item)}
        style={({ pressed }) => [
          styles.ticketCard,
          { transform: [{ scale: pressed ? 0.98 : 1 }] },
          item.featured && styles.featuredCard,
          isBooked && { opacity: 0.75 },
        ]}
      >
        <LinearGradient
          colors={
            isBooked
              ? ['rgba(0,200,83,0.08)', THEME.colors.surfaceElevated, THEME.colors.surface]
              : item.featured
                ? [`${accentColor}1A`, THEME.colors.surfaceElevated, THEME.colors.surface]
                : ['rgba(255,255,255,0.05)', THEME.colors.surface, 'rgba(0,0,0,0.5)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]}
        />

        {isBooked && (
          <View
            style={[StyleSheet.absoluteFillObject, { borderRadius: 20, borderWidth: 1.5, borderColor: THEME.colors.success }]}
            pointerEvents="none"
          />
        )}
        {!isBooked && item.featured && <GlowingBorder color={accentColor} isActive={true} />}
        {!isBooked && !item.featured && (
          <View
            style={[StyleSheet.absoluteFillObject, { borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }]}
            pointerEvents="none"
          />
        )}

        {isBooked ? (
          <View style={[styles.tagBadge, { backgroundColor: THEME.colors.success }]}>
            <Text style={[styles.tagText, { color: '#000' }]}>✓ SECURED</Text>
          </View>
        ) : item.tag ? (
          <View style={[styles.tagBadge, { backgroundColor: item.featured ? accentColor : 'rgba(255,255,255,0.1)' }]}>
            <Text style={[styles.tagText, { color: item.featured ? '#000' : THEME.colors.text }]}>
              {item.tag}
            </Text>
          </View>
        ) : null}

        <View pointerEvents="none">
          <View style={styles.ticketContent}>
            <View style={styles.ticketHeader}>
              <View style={{ flex: 1, paddingRight: 16 }}>
                <Text style={[styles.ticketTitle, { color: isBooked ? THEME.colors.success : (item.featured ? accentColor : THEME.colors.textMuted) }]}>{item.title}</Text>
                <Text style={styles.ticketSubtitle}>{item.subtitle}</Text>
              </View>
              <View style={[styles.iconBox, { backgroundColor: isBooked ? 'rgba(0,200,83,0.1)' : `${accentColor}15`, borderColor: isBooked ? 'rgba(0,200,83,0.3)' : `${accentColor}40`, borderWidth: 1 }]}>
                <Ionicons name={isBooked ? 'checkmark-circle' : item.icon} size={18} color={isBooked ? THEME.colors.success : accentColor} />
              </View>
            </View>

            <View style={styles.ticketMeta}>
              <View style={styles.metaBadge}>
                <Ionicons name="calendar" size={10} color={isBooked ? THEME.colors.success : (item.featured ? accentColor : THEME.colors.text)} />
                <Text style={[styles.metaText, (item.featured || isBooked) && { color: THEME.colors.text }]}>{item.date}</Text>
              </View>
              <View style={styles.metaBadge}>
                <Ionicons name="time" size={10} color={isBooked ? THEME.colors.success : (item.featured ? accentColor : THEME.colors.text)} />
                <Text style={[styles.metaText, (item.featured || isBooked) && { color: THEME.colors.text }]}>6:00 PM</Text>
              </View>
            </View>
          </View>

          {/* Perforated Divider */}
          <View style={styles.dividerContainer}>
            <View style={[styles.cutout, styles.cutoutLeft]} />
            <View style={styles.dashedLine} />
            <View style={[styles.cutout, styles.cutoutRight]} />
          </View>

          <View style={styles.ticketFooter}>
            <View style={styles.priceContainer}>
              <Text style={[styles.priceCurrency, { color: isBooked ? THEME.colors.success : (item.featured ? accentColor : THEME.colors.textMuted) }]}>₹</Text>
              <Text style={[styles.priceValue, isBooked && { color: THEME.colors.textSecondary }]}>{item.price}</Text>
              {item.savings && !isBooked && (
                <Text style={[styles.savingsText, { color: THEME.colors.success }]}>{item.savings}</Text>
              )}
            </View>

            <View
              style={[
                styles.actionBtn,
                { backgroundColor: isBooked ? THEME.colors.success : (item.featured ? accentColor : THEME.colors.bg) },
                !item.featured && !isBooked && { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
              ]}
            >
              {isBooked && <Ionicons name="qr-code-outline" size={14} color="#000" style={{ marginRight: 6 }} />}
              <Text style={[styles.actionBtnText, { color: isBooked || item.featured ? '#000' : THEME.colors.text }]}>
                {isBooked ? 'VIEW PASS' : 'BOOK NOW'}
              </Text>
              {!isBooked && <Ionicons name="arrow-forward" size={14} color={item.featured ? '#000' : THEME.colors.text} style={{ marginLeft: 6 }} />}
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

export default function TicketsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userTickets, setUserTickets] = useState<any[]>([]);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    buttons?: any[];
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const showAlert = (title: string, message: string, buttons?: any[]) => {
    setAlertConfig({ visible: true, title, message, buttons });
  };

  const fetchUserTicket = useCallback(async () => {
    try {
      const backendUser = await authService.getBackendUser();
      if (!backendUser?._id) {
        setLoading(false);
        return;
      }

      const response = await apiHelper.fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/tickets/my?userId=${backendUser._id}`);
      if (response.ok) {
        const result = await response.json();
        setUserTickets(Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []));
      }
    } catch {
      // Silent
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUserTicket();
    }, [fetchUserTicket])
  );

  const handleBookNow = useCallback((ticket: any) => {
    console.log('[Tickets] Clicked:', ticket.id);

    const hasCombo = userTickets.some(t => t.day === 'both');
    const hasDay1 = userTickets.some(t => t.day === 'day1');
    const hasDay2 = userTickets.some(t => t.day === 'day2');

    const isThisTicketBooked = userTickets.some(t =>
      (ticket.id === 'day1' && t.day === 'day1') ||
      (ticket.id === 'day2' && t.day === 'day2') ||
      (ticket.id === 'combo' && t.day === 'both')
    );

    if (isThisTicketBooked) {
      router.push('/prisma/myTickets' as any);
      return;
    }

    if (hasCombo || (ticket.id === 'combo' && (hasDay1 || hasDay2))) {
      showAlert(
        'Ticket Active',
        `You cannot book a ${ticket.id === 'combo' ? 'COMBO' : 'single day'} pass because of your existing tickets.`,
        [
          { text: 'View Passes', onPress: () => router.push('/prisma/myTickets' as any) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    router.push({
      pathname: '/prisma/bookTicket',
      params: {
        id: ticket.id,
        title: ticket.title,
        subtitle: ticket.subtitle,
        price: ticket.price,
        date: ticket.date,
        accent: ticket.accent,
      },
    });
  }, [router, userTickets]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[THEME.colors.bg, '#0A0A0A', THEME.colors.bg]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <VergeHeader
          title="TICKETS"
          rightElement={
            !loading && (
              <TouchableOpacity
                onPress={() => router.push('/prisma/myTickets' as any)}
                activeOpacity={0.7}
                style={styles.myPassButton}
              >
                <Ionicons name="ticket-outline" size={20} color={THEME.colors.accent} />
              </TouchableOpacity>
            )
          }
        />

        {loading ? (
          <VergeLoader message="SECURE UPLINK..." />
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <Animated.View entering={FadeInDown.duration(800).delay(100)} style={styles.cinemaHeader}>
              <Ionicons name="scan-outline" size={24} color={THEME.colors.accent} style={{ opacity: 0.5 }} />
              <Text style={styles.cinemaText}>SECURE ACCESS TERMINAL</Text>
            </Animated.View>

            {TICKET_DATA.map((item, index) => {
              const isThisTicketBooked = userTickets.some(t =>
                (item.id === 'day1' && t.day === 'day1') ||
                (item.id === 'day2' && t.day === 'day2') ||
                (item.id === 'combo' && t.day === 'both')
              );

              return (
                <TicketItem
                  key={item.id}
                  item={item}
                  index={index}
                  onPress={handleBookNow}
                  isBooked={!!isThisTicketBooked}
                />
              );
            })}

            <View style={styles.trustStrip}>
              <View style={styles.trustItem}>
                <Ionicons name="shield-checkmark" size={14} color={THEME.colors.success} />
                <Text style={styles.trustText}>SECURE</Text>
              </View>
              <View style={styles.trustItem}>
                <Ionicons name="flash" size={14} color={THEME.colors.accent} />
                <Text style={styles.trustText}>INSTANT</Text>
              </View>
              <View style={styles.trustItem}>
                <Ionicons name="qr-code" size={14} color={THEME.colors.textMuted} />
                <Text style={styles.trustText}>DIGITAL</Text>
              </View>
            </View>
            <View style={{ height: 40 }} />
          </ScrollView>
        )}

        <VergeAlert
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg },
  scrollContent: { padding: 20, paddingBottom: 40 },
  myPassButton: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },

  cinemaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 107, 0, 0.2)',
  },
  cinemaText: {
    fontFamily: THEME.fonts.primaryBold,
    fontSize: 10,
    color: THEME.colors.accent,
    letterSpacing: 3,
    opacity: 0.8,
  },

  ticketWrapper: {
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  ticketCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: THEME.colors.cardBg,
  },
  featuredCard: {
    transform: [{ scale: 1.02 }],
  },

  tagBadge: {
    position: 'absolute',
    top: 0,
    right: 32,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    zIndex: 10,
  },
  tagText: { fontFamily: THEME.fonts.primaryBlack, fontSize: 9, letterSpacing: 1 },

  ticketContent: { padding: 18, paddingTop: 24 },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  ticketTitle: { fontFamily: THEME.fonts.primaryBlack, fontSize: 11, letterSpacing: 1.5 },
  ticketSubtitle: { fontFamily: THEME.fonts.display, fontSize: 18, color: THEME.colors.text, marginTop: 4, letterSpacing: 1 },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  ticketMeta: { flexDirection: 'row', gap: 10, marginTop: 18 },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  metaText: { fontFamily: THEME.fonts.primaryBold, fontSize: 9, color: THEME.colors.textMuted, letterSpacing: 0.5 },

  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  dashedLine: {
    flex: 1,
    height: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderStyle: 'dashed',
    marginHorizontal: 15,
  },
  cutout: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: THEME.colors.bg,
    position: 'absolute',
  },
  cutoutLeft: { left: -15 },
  cutoutRight: { right: -15 },

  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  priceContainer: { flexDirection: 'row', alignItems: 'flex-start' },
  priceCurrency: { fontFamily: THEME.fonts.primaryBlack, fontSize: 14, marginRight: 2, marginTop: 2 },
  priceValue: { fontFamily: THEME.fonts.primaryBlack, fontSize: 28, color: THEME.colors.text },
  savingsText: { position: 'absolute', bottom: -16, left: 20, fontFamily: THEME.fonts.primaryBold, fontSize: 9, letterSpacing: 1 },

  actionBtn: {
    flexDirection: 'row',
    height: 40,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: { fontFamily: THEME.fonts.primaryBlack, fontSize: 10, letterSpacing: 1 },

  trustStrip: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 32,
    marginTop: 16,
    paddingTop: 24,
  },
  trustItem: { alignItems: 'center', gap: 6 },
  trustText: { fontFamily: THEME.fonts.primaryBold, fontSize: 9, color: THEME.colors.textMuted, letterSpacing: 1 },
});
