import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useSharedValue, withRepeat, withTiming, withSequence, Easing, useAnimatedStyle } from 'react-native-reanimated';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import RazorpayCheckout from 'react-native-razorpay';
import { authService } from '../../src/services/auth';
import { VergeAlert } from '../../src/components/VergeAlert';
import { VergeHeader } from '../../src/components/VergeHeader';
import { VergeLoader } from '../../src/components/VergeLoader';
import { apiHelper } from '../../src/services/api';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL;
const RAZORPAY_KEY_ID = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID!;

const THEME = {
  bg: '#050505',
  cardBg: '#111111',
  surface: '#1A1A1A',
  surfaceElevated: '#242424',
  accent: '#FF6B00',
  text: '#FFFFFF',
  textMuted: '#8F8F8F',
  border: '#1F1F1F',
  borderLight: '#2A2A2A',
  success: '#00C853',
  error: '#FF3D00',
  fonts: {
    primaryBold: 'System', // Fallback, normally you'd use your custom fonts here
    primaryBlack: 'System',
    display: 'System'
  }
};

type FormState = {
  name: string;
  email: string;
  phone: string;
  mongoUserId: string;
};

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

export default function BookTicketScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    console.log('[BookTicket] Screen Mounted with params:', params);
  }, []);

  const ticket = {
    id: params.id as string,
    title: params.title as string || 'PRISMA PASS',
    subtitle: params.subtitle as string || 'GENERAL ADMISSION',
    price: Number(params.price) || 0,
    date: params.date as string || 'TBD',
    accent: params.accent as string || THEME.accent,
  };

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isBackendProfileComplete, setIsBackendProfileComplete] = useState(false);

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

  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    phone: '',
    mongoUserId: '',
  });

  const fetchUserData = useCallback(async () => {
    try {
      const backendUser = await authService.getBackendUser();
      const session = backendUser; // Alias for compatibility

      if (!backendUser) return;

      const bid = backendUser?._id;

      if (backendUser) {
        setForm(prev => ({
          ...prev,
          name: backendUser.name || session?.displayName || '',
          email: backendUser.email || session?.email || '',
          mongoUserId: backendUser._id
        }));
      }

      if (!bid) {
        setLoading(false);
        return;
      }

      const response = await apiHelper.fetch(`${SERVER_URL}/api/users/get?id=${bid}`, {
        method: 'POST'
      });

      if (response.ok) {
        const result = await response.json();
        const userData = result.data;

        // Use backend flag if available, otherwise compute it from the actual fields
        const requiredFields = ['gender', 'dob', 'collegeName', 'studentId'];
        const isComplete = requiredFields.every(f => !!String(userData[f] ?? '').trim());
        setIsBackendProfileComplete(!!userData.isProfileComplete || isComplete);

        setForm((prev) => ({
          ...prev,
          name: userData.name || prev.name,
          email: userData.email || prev.email,
          mongoUserId: userData._id || prev.mongoUserId
        }));
      }
    } catch {
      // Silent fail
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUserData();
    }, [fetchUserData])
  );

  const isProfileIncomplete = !isBackendProfileComplete;
  const totalAmount = ticket.price;

  const handlePreCheck = () => {
    if (!form.phone || form.phone.length < 10) {
      showAlert('Required', 'Please enter a valid WhatsApp number for communication.');
      return;
    }

    setShowPaymentModal(true);
  };

  const startRazorpayPayment = () => {
    setShowPaymentModal(false);

    const options = {
      description: `Admission: ${ticket.title} - ${ticket.subtitle}`,
      image: 'https://res.cloudinary.com/dkidiafve/image/upload/v1771410246/l5ywvm1c6ofpbpwzgmnt.png',
      currency: 'INR',
      key: RAZORPAY_KEY_ID,
      amount: totalAmount * 100,
      name: 'VERGE 2k26 PRISMA',
      prefill: {
        email: form.email,
        contact: form.phone,
        name: form.name,
      },
      theme: { color: ticket.accent },
    };

    RazorpayCheckout.open(options)
      .then((data: any) => {
        handleFinalizeBooking(data.razorpay_payment_id);
      })
      .catch((error: any) => {
        if (error.code === 2) {
          showAlert('Payment Cancelled', 'The transaction was cancelled.');
        } else {
          showAlert(
            'Payment Failed',
            'The transaction could not be completed. Please try again.'
          );
        }
      });
  };

  const handleFinalizeBooking = async (paymentId: string) => {
    setSubmitting(true);
    try {
      const payload = {
        userId: form.mongoUserId,
        day: ticket.id === 'combo' ? 'both' : ticket.id,
        price: totalAmount,
      };

      const response = await apiHelper.fetch(`${SERVER_URL}/api/tickets/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setSubmitting(false);
        showAlert('Booking Confirmed', 'Your concert pass has been secured.', [
          { text: 'View Ticket', onPress: () => router.replace('/(tabs)/profile' as any) },
        ]);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to process ticket');
      }
    } catch (error: any) {
      setSubmitting(false);
      showAlert(
        'Sync Error',
        `Payment successful but ticket generation failed: ${error.message}. Contact support with Payment ID: ${paymentId}`
      );
    }
  };

  const ctaDisabled = submitting || isProfileIncomplete;

  return (
    <View style={styles.root}>
      <LinearGradient colors={[THEME.bg, '#0A0A0A', THEME.bg]} style={StyleSheet.absoluteFill} />
      <SafeAreaView edges={['top']} style={styles.container}>
        <VergeHeader title="CHECKOUT" onBack={() => router.back()} />

        {loading ? (
          <VergeLoader message="SECURE UPLINK..." />
        ) : (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardWrap}>
            <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.contentContainer}
              keyboardShouldPersistTaps="handled"
            >
              {isProfileIncomplete ? (
                <View style={styles.errorCard}>
                  <Ionicons name="alert-circle" size={48} color={THEME.error} />
                  <Text style={styles.errorTitle}>PROFILE INCOMPLETE</Text>
                  <Text style={styles.errorDesc}>Update your profile information to unlock concert ticket booking.</Text>
                  <TouchableOpacity onPress={() => router.push('/(tabs)/profile' as any)} style={styles.errorButton}>
                    <Text style={styles.errorButtonText}>COMPLETE PROFILE</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <Animated.View entering={FadeInDown.duration(800).delay(100)} style={styles.cinemaHeader}>
                    <Ionicons name="scan-outline" size={24} color={ticket.accent} style={{ opacity: 0.5 }} />
                    <Text style={[styles.cinemaText, { color: ticket.accent }]}>SECURE ACCESS TERMINAL</Text>
                  </Animated.View>

                  <Animated.View entering={FadeInDown.duration(600).delay(200).springify().damping(14)}>
                    <View style={styles.ticketCard}>
                      <LinearGradient
                        colors={[`${ticket.accent}1A`, THEME.surfaceElevated, THEME.surface]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]}
                      />
                      <GlowingBorder color={ticket.accent} isActive={true} />

                      <View pointerEvents="none">
                        <View style={styles.ticketContent}>
                          <View style={styles.ticketHeader}>
                            <View style={{ flex: 1, paddingRight: 16 }}>
                              <Text style={[styles.ticketTitle, { color: ticket.accent }]}>{ticket.title}</Text>
                              <Text style={styles.ticketSubtitle}>{ticket.subtitle}</Text>
                            </View>
                            <View style={[styles.iconBox, { backgroundColor: `${ticket.accent}15`, borderColor: `${ticket.accent}40`, borderWidth: 1 }]}>
                              <Ionicons name="flame" size={18} color={ticket.accent} />
                            </View>
                          </View>

                          <View style={styles.ticketMeta}>
                            <View style={styles.metaBadge}>
                              <Ionicons name="calendar" size={10} color={ticket.accent} />
                              <Text style={[styles.metaText, { color: THEME.text }]}>{ticket.date}</Text>
                            </View>
                            <View style={styles.metaBadge}>
                              <Ionicons name="time" size={10} color={ticket.accent} />
                              <Text style={[styles.metaText, { color: THEME.text }]}>6:00 PM</Text>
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
                            <Text style={[styles.priceCurrency, { color: ticket.accent }]}>₹</Text>
                            <Text style={styles.priceValue}>{totalAmount}</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </Animated.View>

                  <Animated.View entering={FadeInDown.duration(600).delay(350).springify().damping(14)}>
                    <SectionHeader title="Your Details" subtitle="Extracted from your profile" />
                    <View style={styles.inlineList}>
                      <InfoRow icon="person-outline" label="Name" value={form.name || 'UNSPECIFIED'} accent={ticket.accent} />
                      <InfoRow icon="mail-outline" label="Email" value={form.email || 'UNSPECIFIED'} accent={ticket.accent} />
                    </View>

                    <Divider />

                    <SectionHeader title="Contact" subtitle="Phone for digital delivery" />
                    <View style={[styles.inputRow, { borderColor: form.phone ? ticket.accent : THEME.border }]}>
                      <Ionicons name="logo-whatsapp" size={18} color="#25D366" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        keyboardType="phone-pad"
                        placeholder="10-digit number"
                        placeholderTextColor={THEME.textMuted}
                        value={form.phone}
                        maxLength={10}
                        onChangeText={(t) => setForm({ ...form, phone: t.replace(/[^0-9]/g, '') })}
                        selectionColor={ticket.accent}
                      />
                    </View>

                    <View style={styles.totalStrip}>
                      <View style={styles.totalLeft}>
                        <Text style={styles.stripLabel}>TOTAL AUTHORIZED</Text>
                      </View>
                      <View>
                        <Text style={styles.stripTotalValue}>₹{totalAmount}</Text>
                      </View>
                    </View>

                    <View style={styles.trustStrip}>
                      <View style={styles.trustItem}>
                        <Ionicons name="shield-checkmark" size={14} color={THEME.success} />
                        <Text style={styles.trustText}>SECURE</Text>
                      </View>
                      <View style={styles.trustItem}>
                        <Ionicons name="flash" size={14} color={ticket.accent} />
                        <Text style={styles.trustText}>INSTANT</Text>
                      </View>
                      <View style={styles.trustItem}>
                        <Ionicons name="qr-code" size={14} color={THEME.textMuted} />
                        <Text style={styles.trustText}>DIGITAL</Text>
                      </View>
                    </View>
                  </Animated.View>
                </>
              )}
            </ScrollView>

            {!isProfileIncomplete && (
              <View style={styles.footer}>
                <TouchableOpacity
                  disabled={ctaDisabled}
                  onPress={handlePreCheck}
                  style={[styles.payButton, ctaDisabled && styles.payButtonDisabled]}
                >
                  <LinearGradient
                    colors={[ticket.accent, ticket.accent + 'CC']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.payGradient}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#000" />
                    ) : (
                      <>
                        <Ionicons name="lock-closed" size={18} color="#000" />
                        <Text style={styles.payText}>CONFIRM & INITIATE PAYMENT</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>

      <Modal visible={showPaymentModal} transparent animationType="slide" onRequestClose={() => setShowPaymentModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>AUTHORIZATION REQUIRED</Text>

            <View style={styles.summaryBlock}>
              <SummaryRow label="PROTOCOL" value="V26 PRISMA" />
              <SummaryRow label="ACCESS LEVEL" value={ticket.subtitle.toUpperCase()} />
              <SummaryRow label="TIMESTAMP" value={ticket.date.toUpperCase()} />
              <View style={styles.modalDivider} />
              <SummaryRow label="ASSET TRANSFER" value={`₹${totalAmount}`} highlight accent={ticket.accent} />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity onPress={startRazorpayPayment} style={[styles.modalPrimaryButton, { backgroundColor: ticket.accent }]}>
                <Text style={styles.modalPrimaryText}>AUTHORIZE TRANSFER</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)} style={styles.modalSecondaryButton}>
                <Text style={styles.modalSecondaryText}>ABORT</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <VergeAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const SectionHeader = ({ title, subtitle }: { title: string; subtitle: string }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <Text style={styles.sectionSubtitle}>{subtitle}</Text>
  </View>
);

const Divider = () => <View style={styles.sectionDivider} />;

const InfoRow = ({
  icon,
  label,
  value,
  accent
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  accent: string;
}) => (
  <View style={styles.infoRow}>
    <View style={styles.infoLeft}>
      <Ionicons name={icon} size={16} color={accent} />
      <Text style={styles.infoLabel}>{label}</Text>
    </View>
    <Text style={styles.infoValue} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

const SummaryRow = ({
  label,
  value,
  highlight = false,
  accent = THEME.accent
}: {
  label: string;
  value: string;
  highlight?: boolean;
  accent?: string;
}) => (
  <View style={styles.summaryRow}>
    <Text style={[styles.summaryLabel, highlight && { color: accent, fontSize: 13 }]}>{label}</Text>
    <Text style={[styles.summaryValue, highlight && { color: accent, fontSize: 18 }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  container: { flex: 1 },
  keyboardWrap: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 18 },
  contentContainer: { paddingTop: 16, paddingBottom: 124 },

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
    letterSpacing: 3,
    opacity: 0.8,
  },

  ticketCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: THEME.cardBg,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  ticketContent: { padding: 18, paddingTop: 24 },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  ticketTitle: { fontFamily: THEME.fonts.primaryBlack, fontSize: 11, letterSpacing: 1.5 },
  ticketSubtitle: { fontFamily: THEME.fonts.display, fontSize: 18, color: THEME.text, marginTop: 4, letterSpacing: 1 },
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
  metaText: { fontFamily: THEME.fonts.primaryBold, fontSize: 9, color: THEME.textMuted, letterSpacing: 0.5 },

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
    backgroundColor: THEME.bg,
    position: 'absolute',
  },
  cutoutLeft: { left: -15 },
  cutoutRight: { right: -15 },

  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    backgroundColor: 'rgba(0,0,0,0.2)'
  },
  priceContainer: { flexDirection: 'row', alignItems: 'flex-start' },
  priceCurrency: { fontFamily: THEME.fonts.primaryBlack, fontSize: 14, marginRight: 2, marginTop: 2 },
  priceValue: { fontFamily: THEME.fonts.primaryBlack, fontSize: 28, color: THEME.text },

  sectionHeader: { marginTop: 8, marginBottom: 8 },
  sectionTitle: { color: THEME.text, fontSize: 14, fontFamily: THEME.fonts.primaryBlack, letterSpacing: 0.4 },
  sectionSubtitle: { color: THEME.textMuted, fontSize: 12, marginTop: 2 },
  sectionDivider: { height: 1, backgroundColor: THEME.border, marginVertical: 16 },
  inlineList: { backgroundColor: THEME.cardBg, borderRadius: 12, borderWidth: 1, borderColor: THEME.border, overflow: 'hidden' },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: THEME.border },
  infoLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  infoLabel: { color: THEME.textMuted, fontSize: 11, fontFamily: THEME.fonts.primaryBold, letterSpacing: 0.5 },
  infoValue: { color: THEME.text, fontSize: 12, fontWeight: '700', maxWidth: '56%', textAlign: 'right' },
  inputRow: { height: 54, borderRadius: 10, borderWidth: 1, backgroundColor: THEME.cardBg, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: THEME.text, fontWeight: '700', fontSize: 14 },

  totalStrip: { marginTop: 24, marginBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderBottomWidth: 1, borderColor: THEME.borderLight, paddingVertical: 12 },
  totalLeft: { gap: 4 },
  stripLabel: { color: THEME.textMuted, fontSize: 11, fontFamily: THEME.fonts.primaryBlack, letterSpacing: 1 },
  stripTotalValue: { color: THEME.text, fontSize: 20, fontFamily: THEME.fonts.primaryBlack, textAlign: 'right' },

  trustStrip: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 32,
    marginTop: 16,
    paddingTop: 16,
  },
  trustItem: { alignItems: 'center', gap: 6 },
  trustText: { fontFamily: THEME.fonts.primaryBold, fontSize: 9, color: THEME.textMuted, letterSpacing: 1 },

  footer: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18, borderTopWidth: 1, borderTopColor: THEME.border, backgroundColor: THEME.bg },
  payButton: { borderRadius: 14, overflow: 'hidden' },
  payButtonDisabled: { opacity: 0.5 },
  payGradient: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  payText: { color: '#000', fontSize: 12, fontFamily: THEME.fonts.primaryBlack, letterSpacing: 1 },
  errorCard: { backgroundColor: 'rgba(255, 61, 0, 0.1)', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: 'rgba(255, 61, 0, 0.3)', alignItems: 'center', marginTop: 20 },
  errorTitle: { color: THEME.text, fontSize: 18, fontFamily: THEME.fonts.primaryBlack, marginTop: 12, letterSpacing: 1 },
  errorDesc: { color: THEME.textMuted, textAlign: 'center', fontSize: 12, marginTop: 8, marginBottom: 20 },
  errorButton: { backgroundColor: THEME.error, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  errorButtonText: { color: '#FFF', fontSize: 12, fontFamily: THEME.fonts.primaryBlack, letterSpacing: 1 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.8)' },
  modalContent: { backgroundColor: THEME.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderTopWidth: 1, borderTopColor: THEME.border, overflow: 'hidden' },
  modalHandle: { width: 40, height: 4, backgroundColor: THEME.borderLight, alignSelf: 'center', borderRadius: 2, marginBottom: 20 },
  modalTitle: { color: THEME.text, fontSize: 18, fontFamily: THEME.fonts.primaryBlack, marginBottom: 16, letterSpacing: 1, textAlign: 'center' },
  summaryBlock: { backgroundColor: THEME.cardBg, borderWidth: 1, borderColor: THEME.borderLight, borderRadius: 14, padding: 14, gap: 10, marginBottom: 22 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { color: THEME.textMuted, fontSize: 11, fontFamily: THEME.fonts.primaryBold, letterSpacing: 1 },
  summaryValue: { color: THEME.text, fontSize: 12, fontFamily: THEME.fonts.primaryBlack, letterSpacing: 1 },
  modalDivider: { height: 1, backgroundColor: THEME.border, marginVertical: 4 },
  modalActions: { gap: 10 },
  modalPrimaryButton: { paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  modalPrimaryText: { color: '#000', fontFamily: THEME.fonts.primaryBlack, fontSize: 12, letterSpacing: 1 },
  modalSecondaryButton: { backgroundColor: THEME.cardBg, paddingVertical: 16, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: THEME.borderLight },
  modalSecondaryText: { color: THEME.textMuted, fontFamily: THEME.fonts.primaryBlack, fontSize: 11, letterSpacing: 1 },
});
