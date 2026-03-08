import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Pressable,
  Alert
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  FadeInDown,
} from 'react-native-reanimated';
import { authService } from '@/services/auth';
import { THEME } from '@/constants/Theme';
import { VergeHeader } from '@/components/VergeHeader';
import { VergeLoader } from '@/components/VergeLoader';
import { VergeAlert } from '@/components/VergeAlert';
import { apiHelper } from '@/services/api';
import { useAppContext } from '@/context/AppContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.82;
const CARD_MARGIN = 10;

const SECTORS = [
  { id: 'Boys', title: 'MALE SECTOR' },
  { id: 'Girls', title: 'FEMALE SECTOR' },
];

const HostelCard = React.memo(({ item, index, onPress }: { item: any; index: number; onPress: (id: string) => void }) => {
  const scale = useSharedValue(1);

  const handlePressIn = () => { scale.value = withTiming(0.97, { duration: 150 }); };
  const handlePressOut = () => { scale.value = withTiming(1, { duration: 150 }); };

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    return { transform: [{ scale: scale.value }] };
  });

  const isGirls = item.gender.toLowerCase() === 'female';
  const accentColor = isGirls ? '#FF2D55' : THEME.colors.accent;

  return (
    <Animated.View
      entering={FadeInDown.duration(400).delay(index * 100)}
      style={styles.cardWrapper}
    >
      <Animated.View style={[animatedStyle, { flex: 1 }]}>
        <Pressable
          onPress={() => onPress(item._id)}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={styles.cardContainer}
        >
          <Image
            source={require('../../assets/schedule-bg.png')}
            style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.15 }] }]}
            contentFit="cover"
            transition={300}
          />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)' }]} />

          <View style={styles.cardMain}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{item.name.toUpperCase()}</Text>
            </View>

            <Text style={styles.cardDesc}>{item.description}</Text>

            <View style={styles.cardBody}>
              <View style={styles.featureRow}>
                <View style={styles.featureItem}>
                  <Ionicons name="people-outline" size={18} color={THEME.colors.textSecondary} />
                  <Text style={styles.featureText}>{item.beds} BEDS</Text>
                </View>
                <View style={styles.featureItem}>
                  <Ionicons
                    name={item.messIncluded ? "restaurant-outline" : "fast-food-outline"}
                    size={18}
                    color={item.messIncluded ? THEME.colors.accent : THEME.colors.textMuted}
                  />
                  <Text style={[styles.featureText, item.messIncluded && { color: THEME.colors.accent }]}>
                    {item.messIncluded ? 'MESS INCL.' : 'NO MESS'}
                  </Text>
                </View>
              </View>

              <View style={styles.priceSection}>
                <Text style={styles.priceLabel}>TOTAL PACKAGE RATE</Text>
                <View style={styles.priceContainer}>
                  <Text style={styles.priceCurrency}>₹</Text>
                  <Text style={styles.priceValue}>{item.price}</Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onPress(item._id)}
                style={[styles.bookBtn, { backgroundColor: accentColor }]}
              >
                <Text style={styles.bookBtnText}>Book Now</Text>
                <Ionicons name="chevron-forward" size={16} color="#000" />
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
});

export default function Accommodation() {
  const router = useRouter();
  const { isGuest } = useAppContext();
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    if (isGuest) {
      router.replace('/dashboard');
      return;
    }
  }, [isGuest]);

  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [selectedGender, setSelectedGender] = useState('Boys');
  const [loading, setLoading] = useState(true);
  const [bookedDays, setBookedDays] = useState<string[]>([]);
  const [hostels, setHostels] = useState<any[]>([]);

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

  const fetchHostels = async () => {
    try {
      const response = await apiHelper.fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/hostels`);
      if (response.ok) {
        const result = await response.json();
        setHostels(result.data || result);
      }
    } catch (error) {
      // Silent fail
    }
  };

  const fetchUserProfile = async (userId: string) => {
    try {
      if (!userId) return;
      const response = await apiHelper.fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/users/get?id=${userId}`, {
        method: 'POST'
      });
      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          setUserProfile((prev: any) => ({ ...prev, ...result.data }));
        }
      }
    } catch (error) {
      // Silent fail
    }
  };

  const checkExistingBooking = async (userId: string) => {
    try {
      if (!userId) return;
      const response = await apiHelper.fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/accommodation/my?userId=${userId}`);
      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          const bookings = Array.isArray(result.data) ? result.data : [result.data];
          let days: string[] = [];
          bookings.forEach((b: any) => {
            if (b.days === 'both') days.push('day1', 'day2');
            else if (b.days === 'day1') days.push('day1');
            else if (b.days === 'day2') days.push('day2');
          });
          setBookedDays(days);
        }
      }
    } catch (error) {
      // Silent fail
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchHostels();

      const backendUser = await authService.getBackendUser();
      setUser(backendUser);

      if (backendUser) {
        setUserProfile(backendUser);
        const bid = backendUser._id || '';
        await Promise.all([
          fetchUserProfile(bid),
          checkExistingBooking(bid)
        ]);
      }
      setLoading(false);
    };

    init();
  }, []);

  const hGender = useMemo(() => selectedGender === 'Boys' ? 'male' : 'female', [selectedGender]);

  const getMissingProfileFields = useCallback((profile: any) => {
    const missing: string[] = [];

    const hasValue = (value: any) => String(value ?? '').trim().length > 0;
    const phone = String(profile?.phone ?? '').trim();
    const aadhaar = String(profile?.aadhaarNumber ?? '').trim();

    if (!/^[0-9]{10}$/.test(phone)) missing.push('PHONE');
    if (!hasValue(profile?.gender)) missing.push('GENDER');
    if (!hasValue(profile?.dob)) missing.push('DOB');
    if (!hasValue(profile?.collegeName)) missing.push('COLLEGE');
    if (!hasValue(profile?.studentId)) missing.push('STUDENT ID');
    if (!/^[0-9]{12}$/.test(aadhaar)) missing.push('AADHAAR NUMBER');
    if (!hasValue(profile?.aadhaarImage)) missing.push('AADHAAR IMAGE');
    if (!hasValue(profile?.studentIdImage)) missing.push('STUDENT ID IMAGE');

    return missing;
  }, []);

  const carouselRef = useRef<FlatList>(null);

  const topCarouselRef = useRef<FlatList>(null);
  const [currentTopIndex, setCurrentTopIndex] = useState(0);

  useEffect(() => {
    setCurrentTopIndex(0);
    topCarouselRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [selectedGender]);


  const handlePrevSector = useCallback(() => {
    const currentIndex = SECTORS.findIndex(s => s.id === selectedGender);
    if (currentIndex > 0) {
      carouselRef.current?.scrollToIndex({ index: currentIndex - 1, animated: true });
    }
  }, [selectedGender]);

  const handleNextSector = useCallback(() => {
    const currentIndex = SECTORS.findIndex(s => s.id === selectedGender);
    if (currentIndex >= 0 && currentIndex < SECTORS.length - 1) {
      carouselRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    }
  }, [selectedGender]);

  const handleBooking = useCallback(async (id: string) => {
    const session = await authService.getBackendUser();
    if (!session && !userProfile) {
      showAlert('Link Lost', 'Please establish session to reserve pod.');
      router.replace("/login");
      return;
    }

    const hostel = hostels.find(h => h._id === id);
    const hostelGender = (hostel?.gender || hGender).toLowerCase();

    // 1. Incomplete Profile Check
    const missingFields = getMissingProfileFields(userProfile);
    if (missingFields.length > 0) {
      showAlert('Profile Incomplete', 'Update your profile information to unlock booking.', [
        { text: 'Go to Profile', onPress: () => router.push('/(tabs)/profile') },
        { text: 'Cancel', style: 'cancel' }
      ]);
      return;
    }

    // 2. Immediate Gender Mismatch Check
    const profileGender = String(userProfile?.gender || '').toLowerCase();
    const targetSectorGender = hostelGender;

    if (profileGender && targetSectorGender && profileGender !== targetSectorGender) {
      showAlert(
        'Access Denied',
        `Your profile indicates you are ${profileGender.toUpperCase()}. You can only book accommodations in the ${profileGender.toUpperCase()} sector.`
      );
      return;
    }

    if (bookedDays.includes('day1') && bookedDays.includes('day2')) {
      showAlert(
        'Deployment Complete',
        'You have already secured accommodations for all available days.',
        [
          { text: 'View Deployment', onPress: () => router.push('/(Hostel)/BookedHostel' as any) },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
      return;
    }

    const isTwoDayRoom = String(hostel?.name || '').toLowerCase().includes('2 day');
    if (isTwoDayRoom && bookedDays.length > 0) {
      showAlert('Restricted', 'For partial accommodation upgrades, you must select the appropriate 1-day package. The 2-day combined package is blocked.');
      return;
    }

    router.push({
      pathname: "/(Hostel)/HostelRegister" as any,
      params: {
        hostelId: id,
        hostelName: hostel?.name || 'Unknown Hostel',
        userId: userProfile._id,
        hostelGender: targetSectorGender,
        hostelPrice: hostel?.price || 0,
        messIncluded: hostel?.messIncluded ? 'true' : 'false',
        concertPassIncluded: hostel?.concertPassIncluded ? 'true' : 'false',
        bookedDays: JSON.stringify(bookedDays),
      }
    });
  }, [userProfile, router, bookedDays, hGender, hostels, getMissingProfileFields]);


  const filteredHostels = useMemo(() => {
    return hostels.filter(h => {
      const targetGender = selectedGender === 'Boys' ? 'male' : 'female';
      const genderMatch = h.gender.toLowerCase() === targetGender;
      return genderMatch;
    });
  }, [selectedGender, hostels]);

  const handleTopViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const index = viewableItems[0].index;
      if (index !== null && index !== undefined) {
        setCurrentTopIndex(index);
      }
    }
  }).current;

  const handlePrevTop = useCallback(() => {
    if (currentTopIndex > 0) {
      topCarouselRef.current?.scrollToIndex({ index: currentTopIndex - 1, animated: true });
    }
  }, [currentTopIndex]);

  const handleNextTop = useCallback(() => {
    const maxIndex = Math.max(0, filteredHostels.length - 1);
    if (currentTopIndex < maxIndex) {
      topCarouselRef.current?.scrollToIndex({ index: currentTopIndex + 1, animated: true });
    }
  }, [currentTopIndex, filteredHostels.length]);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const index = viewableItems[0].index;
      if (index !== null && index !== undefined) {
        setSelectedGender(SECTORS[index].id);
      }
    }
  }).current;

  return (
    <View style={{ flex: 1, backgroundColor: THEME.colors.bg }}>
      <SafeAreaView edges={['top']} style={styles.container}>
        <VergeHeader
          title="STAY"
          rightElement={
            !loading && (
              <TouchableOpacity
                onPress={() => router.push('/(Hostel)/BookedHostel' as any)}
                activeOpacity={0.7}
                style={styles.myPodButton}
              >
                <Ionicons name="bed-outline" size={20} color={THEME.colors.accent} />
              </TouchableOpacity>
            )
          }
        />

        {loading ? (
          <VergeLoader message="LOADING..." />
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', position: 'relative' }}>
            <FlatList
              ref={topCarouselRef}
              data={filteredHostels}
              horizontal
              showsHorizontalScrollIndicator={false}
              onViewableItemsChanged={handleTopViewableItemsChanged}
              viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
              snapToInterval={CARD_WIDTH + (CARD_MARGIN * 2)}
              snapToAlignment="start"
              decelerationRate="fast"
              disableIntervalMomentum={true}
              keyExtractor={(item) => item._id}
              renderItem={({ item, index }) => <HostelCard item={item} index={index} onPress={handleBooking} />}
              contentContainerStyle={styles.horizontalListContent}
              removeClippedSubviews={true}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="alert-circle-outline" size={48} color={THEME.colors.textMuted} />
                  <Text style={styles.emptyText}>NO SECTOR DATA FOUND</Text>
                </View>
              }
            />

            {filteredHostels.length > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 60, paddingVertical: 15 }}>
                <TouchableOpacity
                  onPress={handlePrevTop}
                  disabled={currentTopIndex === 0}
                  hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                >
                  <ChevronLeft
                    size={28}
                    color={currentTopIndex === 0 ? 'rgba(255,255,255,0.2)' : THEME.colors.textMuted}
                    strokeWidth={2.5}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleNextTop}
                  disabled={currentTopIndex === Math.max(0, filteredHostels.length - 1)}
                  hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                >
                  <ChevronRight
                    size={28}
                    color={currentTopIndex === Math.max(0, filteredHostels.length - 1) ? 'rgba(255,255,255,0.2)' : THEME.colors.textMuted}
                    strokeWidth={2.5}
                  />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.footerSection}>
              <View style={styles.carouselWrap}>
                <TouchableOpacity
                  style={[styles.chevronWrap, styles.chevronLeftWrap]}
                  onPress={handlePrevSector}
                  disabled={selectedGender === SECTORS[0].id}
                  hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                >
                  <ChevronLeft
                    size={24}
                    color={selectedGender === SECTORS[0].id ? 'rgba(255,255,255,0.2)' : THEME.colors.textMuted}
                    strokeWidth={2.5}
                  />
                </TouchableOpacity>

                <FlatList
                  ref={carouselRef}
                  data={SECTORS}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onViewableItemsChanged={onViewableItemsChanged}
                  viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
                  decelerationRate="fast"
                  snapToInterval={SCREEN_WIDTH}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <View style={styles.sectorCardContainer}>
                      <View style={styles.sectorCard}>
                        <Image
                          source={item.id === 'Boys' ? require('../../assets/boys.png') : require('../../assets/girls.png')}
                          style={styles.sectorImage}
                          contentFit="cover" transition={300}
                        />
                        <LinearGradient
                          colors={['rgba(0,0,0,0.2)', 'rgba(0,0,0,0.9)']}
                          style={StyleSheet.absoluteFill}
                        />
                        <View style={styles.sectorContent}>
                          <Text style={styles.sectorTitle}>{item.title}</Text>
                          <View style={styles.indicatorContainer}>
                            <View style={[styles.dot, selectedGender === 'Boys' ? styles.dotActive : styles.dotInactive]} />
                            <View style={[styles.dot, selectedGender === 'Girls' ? styles.dotActive : styles.dotInactive]} />
                          </View>
                        </View>
                      </View>
                    </View>
                  )}
                />

                <TouchableOpacity
                  style={[styles.chevronWrap, styles.chevronRightWrap]}
                  onPress={handleNextSector}
                  disabled={selectedGender === SECTORS[SECTORS.length - 1].id}
                  hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                >
                  <ChevronRight
                    size={24}
                    color={selectedGender === SECTORS[SECTORS.length - 1].id ? 'rgba(255,255,255,0.2)' : THEME.colors.textMuted}
                    strokeWidth={2.5}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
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
  container: { flex: 1 },
  myPodButton: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  listContent: { padding: 20, paddingBottom: 100 },
  horizontalListContent: {
    paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH - (CARD_MARGIN * 2)) / 2,
    alignItems: 'center'
  },

  cardWrapper: {
    width: CARD_WIDTH,
    marginHorizontal: CARD_MARGIN,
    height: 440,
  },
  cardContainer: {
    flex: 1,
    backgroundColor: '#111',
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  cardMain: { flex: 1, padding: 28, justifyContent: 'center' },
  cardHeader: { marginBottom: 16, alignItems: 'center' },
  cardTitle: { fontSize: 20, fontWeight: '900', color: THEME.colors.text, letterSpacing: 1, textAlign: 'center' },

  cardDesc: { fontSize: 14, color: THEME.colors.textSecondary, lineHeight: 20, marginBottom: 28, textAlign: 'center' },

  cardBody: { gap: 24 },
  featureRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, backgroundColor: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 20 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 12, fontWeight: '800', color: THEME.colors.textSecondary, letterSpacing: 0.5 },

  priceSection: { alignItems: 'center' },
  priceLabel: { fontSize: 10, fontWeight: '900', color: THEME.colors.textMuted, letterSpacing: 1.5, marginBottom: 6 },
  priceContainer: { flexDirection: 'row', alignItems: 'baseline' },
  priceCurrency: { fontSize: 20, fontWeight: '800', color: THEME.colors.accent, marginRight: 4 },
  priceValue: { fontSize: 44, fontWeight: '900', color: THEME.colors.text, letterSpacing: -1 },
  priceUnit: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMuted, marginLeft: 6 },

  bookBtn: {
    flexDirection: 'row',
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
  },
  bookBtnText: { fontSize: 13, fontWeight: '900', color: '#000', letterSpacing: 1 },

  footerSection: { paddingBottom: 24, paddingTop: 10 },
  carouselWrap: { position: 'relative' },
  chevronWrap: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', zIndex: 20 },
  chevronLeftWrap: { left: 28 },
  chevronRightWrap: { right: 28 },
  sectorCardContainer: { width: SCREEN_WIDTH, paddingHorizontal: 20 },
  sectorCard: { height: 140, backgroundColor: '#000', borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  sectorImage: { width: '100%', height: '100%', position: 'absolute' },
  sectorContent: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  sectorTitle: { fontSize: 22, fontWeight: '900', color: THEME.colors.text, letterSpacing: 1 },
  indicatorContainer: { flexDirection: 'row', gap: 8, marginTop: 12 },
  dot: { height: 4, borderRadius: 2 },
  dotActive: { width: 24, backgroundColor: THEME.colors.accent },
  dotInactive: { width: 8, backgroundColor: 'rgba(255,255,255,0.45)' },

  emptyContainer: { width: SCREEN_WIDTH - 64, alignItems: 'center', gap: 12 },
  emptyText: { textAlign: 'center', color: THEME.colors.textMuted, fontSize: 12, fontWeight: '900', letterSpacing: 1 },
});
