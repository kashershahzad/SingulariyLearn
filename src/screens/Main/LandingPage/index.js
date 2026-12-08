import {
  ActivityIndicator,
  Animated,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {Images} from '../../../assets/images';
import ImageFast from '../../../components/ImageFast';
import ScreenWrapper from '../../../components/ScreenWrapper';
import CustomText from '../../../components/CustomText';
import Icons from '../../../components/Icons';
import ProgressBar from '../../../components/ProgressBar';
import fonts from '../../../assets/fonts';
import SearchInput from '../../../components/SearchInput';
import SpotlightFeatures from './SpotlightFeatures';
import TrendingCard from './TrendingCard';
import CustomInput from '../../../components/CustomInput';
import CustomButton from '../../../components/CustomButton';
import {ApiRequest} from '../../../services/ApiRequest';
import {pushStackScreen} from '../../../navigation/pushStackScreen';
import TabMoreMenu from '../../../components/TabMoreMenu';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';

const BANNER_LANG_KEYS = {
  en: ['en'],
  ur: ['ur', 'urdu'],
  ar: ['arabic', 'ar'],
  arabic: ['arabic', 'ar'],
  spanish: ['spanish', 'es'],
  hindi: ['hindi', 'hi'],
  farsi: ['farsi', 'fa', 'persian'],
  pashto: ['pashto', 'ps'],
  punjabi: ['punjabi', 'pa'],
  punjabi_gurmukhi: ['Punjabi_Gu', 'punjabi_gurmukhi', 'punjabi_gu'],
};

const resolveLocalized = (value, lang) => {
  if (!value) {
    return '';
  }

  if (typeof value === 'object') {
    const keys = BANNER_LANG_KEYS[String(lang || 'en').toLowerCase()] || [
      String(lang || 'en'),
    ];
    for (const key of keys) {
      if (value[key]) {
        return value[key];
      }
    }
    return value.en || value[Object.keys(value)[0]] || '';
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === 'object' && parsed !== null) {
        return resolveLocalized(parsed, lang);
      }
      return value;
    } catch {
      return value;
    }
  }

  return String(value);
};

const parseLocalized = (value, lang) => resolveLocalized(value, lang);

const formatPrice = value => {
  if (value === undefined || value === null || value === '') {
    return '';
  }
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return '';
  }
  return `$${amount.toFixed(2)}`;
};

const isTruthyFlag = value =>
  value === true || value === 1 || value === '1';

const hasCourseAccess = course =>
  isTruthyFlag(course?.user_purchased) ||
  isTruthyFlag(course?.is_purchased) ||
  isTruthyFlag(course?.purchased) ||
  isTruthyFlag(course?.user_has_access);

const ALL_COURSES_CHIP_ID = 'all';

const getCategoryIcon = item => {
  const raw =
    item?.icon ||
    item?.icon_url ||
    item?.thumb ||
    item?.cat_img ||
    item?.image ||
    item?.logo ||
    '';
  return raw ? String(raw) : null;
};

const WHY_ITEMS = [
  {
    id: 'expert',
    icon: 'book-outline',
    label: 'screens.landing.whyExpert',
    desc: 'screens.landing.whyExpertDesc',
    tint: '#E8F4FF',
    color: '#0298EF',
  },
  {
    id: 'audio',
    icon: 'volume-high-outline',
    label: 'screens.landing.whyAudio',
    desc: 'screens.landing.whyAudioDesc',
    tint: '#E8F8EF',
    color: '#16A34A',
  },
  {
    id: 'languages',
    icon: 'language-outline',
    label: 'screens.landing.whyLanguages',
    desc: 'screens.landing.whyLanguagesDesc',
    tint: '#F3E8FF',
    color: '#7C3AED',
  },
  {
    id: 'progress',
    icon: 'stats-chart-outline',
    label: 'screens.landing.whyProgress',
    desc: 'screens.landing.whyProgressDesc',
    tint: '#FFF4E8',
    color: '#EA580C',
  },
];

const FadeInView = ({children, delay = 0, style}) => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 450,
      delay,
      useNativeDriver: true,
    });

    animation.start();
    return () => animation.stop();
  }, [delay, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [14, 0],
              }),
            },
          ],
        },
      ]}>
      {children}
    </Animated.View>
  );
};

const index = ({navigation}) => {
  const {t} = useTranslation();
  const {colors, isDarkMode} = useTheme();
  const styles = useThemedStyles(createLandingStyles);
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [categoryChips, setCategoryChips] = useState([
    {id: ALL_COURSES_CHIP_ID, labelKey: 'screens.landing.allCourses', icon: null},
  ]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [hasPurchasedCourse, setHasPurchasedCourse] = useState(false);
  const [homeData, setHomeData] = useState(null);
  const [heroBanner, setHeroBanner] = useState(null);
  const currentLanguage = useSelector(state => state.language.language);
  const token = useSelector(state => state.authConfig.token);
  const isLoggedIn = Boolean(token);

  const heroBannerUri =
    heroBanner?.image_url || heroBanner?.image || heroBanner?.banner_image || null;
  const heroTitleText = useMemo(
    () => resolveLocalized(heroBanner?.title, currentLanguage),
    [heroBanner, currentLanguage],
  );
  const heroSubtitleText = useMemo(
    () => resolveLocalized(heroBanner?.subtitle, currentLanguage),
    [heroBanner, currentLanguage],
  );
  const fetchHomeData = useCallback(async () => {
    if (!token) {
      setHomeData(null);
      setHasPurchasedCourse(false);
      return;
    }
    try {
      const response = await ApiRequest({
        type: 'app_home',
        user_id: token,
      });
      if (response?.data?.result) {
        setHomeData(response.data);
      } else {
        setHomeData(null);
      }
    } catch (error) {
      console.log('Landing app_home error:', error);
      setHomeData(null);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      fetchHomeData();
    }, [fetchHomeData]),
  );

  useEffect(() => {
    let cancelled = false;

    const fetchBanners = async () => {
      try {
        const response = await ApiRequest({type: 'banners'});
        if (cancelled) {
          return;
        }
        const list = Array.isArray(response?.data?.data)
          ? response.data.data
          : [];
        setHeroBanner(list[0] || null);
      } catch (error) {
        console.log('Landing banners error:', error);
        if (!cancelled) {
          setHeroBanner(null);
        }
      }
    };

    fetchBanners();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchCategories = async () => {
      setLoadingCategories(true);
      try {
        const response = await ApiRequest({
          type: 'get_data',
          table_name: 'categories_useful',
          limit: '10',
        });
          
        if (cancelled) {
          return;
        }

        if (response?.status === 200) {
          const raw = Array.isArray(response.data?.data)
            ? response.data.data
            : [];
          const mapped = raw.map(item => ({
            id: String(item.id),
            label:
              parseLocalized(item.title, currentLanguage) ||
              parseLocalized(item.name, currentLanguage) ||
              '',
            icon: getCategoryIcon(item),
          }));
          setCategoryChips([
            {
              id: ALL_COURSES_CHIP_ID,
              labelKey: 'screens.landing.allCourses',
              icon: null,
            },
            ...mapped,
          ]);
        } else {
          setCategoryChips([
            {
              id: ALL_COURSES_CHIP_ID,
              labelKey: 'screens.landing.allCourses',
              icon: null,
            },
          ]);
        }
      } catch {
        if (!cancelled) {
          setCategoryChips([
            {
              id: ALL_COURSES_CHIP_ID,
              labelKey: 'screens.landing.allCourses',
              icon: null,
            },
          ]);
        }
      } finally {
        if (!cancelled) {
          setLoadingCategories(false);
        }
      }
    };

    fetchCategories();

    return () => {
      cancelled = true;
    };
  }, [currentLanguage]);

  useEffect(() => {
    let cancelled = false;

    const fetchCourses = async () => {
      setLoadingCourses(true);
      try {
        const body = {
          type: 'get_data',
          table_name: 'courses',
          limit: '100',
        };

        if (isLoggedIn) {
          body.for_user = '1';
          body.user_id = token;
        }

        if (selectedCategoryId !== 'all') {
          body.category_id = String(selectedCategoryId);
        }

        console.log('[COURSES API] request', body);
        const response = await ApiRequest(body);
        console.log('[COURSES API] response', response);

        if (cancelled) {
          return;
        }

        if (response?.status === 200) {
          const list = response.data?.data ?? [];
          setCourses(list);
          if (isLoggedIn) {
            const anyPurchased = list.some(hasCourseAccess);
            console.log('[HOME] course purchase check', {
              category: selectedCategoryId,
              anyPurchased,
              flags: list.map(c => ({
                id: c.id,
                user_purchased: c.user_purchased,
                is_purchased: c.is_purchased,
                user_has_access: c.user_has_access,
              })),
            });
            // "all" is source of truth; filtered lists only confirm purchase
            if (selectedCategoryId === 'all') {
              setHasPurchasedCourse(anyPurchased);
            } else if (anyPurchased) {
              setHasPurchasedCourse(true);
            }
          } else {
            setHasPurchasedCourse(false);
          }
        } else {
          setCourses([]);
          if (selectedCategoryId === 'all') {
            setHasPurchasedCourse(false);
          }
        }
      } catch {
        if (!cancelled) {
          setCourses([]);
          if (selectedCategoryId === 'all') {
            setHasPurchasedCourse(false);
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingCourses(false);
        }
      }
    };

    fetchCourses();

    return () => {
      cancelled = true;
    };
  }, [selectedCategoryId, isLoggedIn, token]);

  const mappedCourses = useMemo(() => {
    return courses.map(course => {
      const title = parseLocalized(course.name, currentLanguage);
      const subtitle = parseLocalized(course.description, currentLanguage);
      const tag = parseLocalized(course.tag, currentLanguage);
      const category =
        parseLocalized(course.category, currentLanguage) || tag || '';
      const rating = course.rating ?? course.avg_rating;
      const reviewCount = course.reviews_count ?? course.review_count;

      return {
        id: String(course.id),
        courseId: String(course.id),
        title,
        subtitle,
        tag,
        category,
        cover: course.cover ? String(course.cover) : '',
        price: course.price,
        priceLabel: formatPrice(course.price),
        lessonCount: Number(course.total_lesson) || 0,
        questionCount:
          Number(course.total_questions) ||
          Number(course.questions_count) ||
          Number(course.total_question) ||
          0,
        appleProductId: String(course.apple_product_id || '').trim(),
        googleProductId: String(course.google_product_id || '').trim(),
        isPurchased: hasCourseAccess(course),
        hasAudio:
          course.has_audio === true ||
          course.has_audio === 1 ||
          course.has_audio === '1',
        hasVideo:
          course.has_video === true ||
          course.has_video === 1 ||
          course.has_video === '1',
      };
    });
  }, [courses, currentLanguage]);

  const searchQuery = search.trim().toLowerCase();
  const isFilteredView =
    selectedCategoryId !== 'all' || searchQuery.length > 0;

  const searchResults = useMemo(() => {
    if (!searchQuery) {
      return [];
    }

    return mappedCourses.filter(
      course =>
        course.title.toLowerCase().includes(searchQuery) ||
        course.subtitle.toLowerCase().includes(searchQuery) ||
        course.category.toLowerCase().includes(searchQuery) ||
        course.tag.toLowerCase().includes(searchQuery),
    );
  }, [mappedCourses, searchQuery]);

  const displayCourses = searchQuery ? searchResults : mappedCourses;

  const continueLearning = homeData?.continue_learning;
  // app_home often returns continue_learning even without purchase — do NOT treat it as owned
  const showOwnedLearningSections = isLoggedIn && hasPurchasedCourse;
  const canShowContinueLearning =
    showOwnedLearningSections &&
    continueLearning &&
    continueLearning.has_data !== false;
  const continueTitle =
    parseLocalized(continueLearning?.lesson_title, currentLanguage) ||
    parseLocalized(continueLearning?.lesson?.name, currentLanguage) ||
    t('screens.home.continueLearningFallback');
  const continueCourseTitle =
    parseLocalized(continueLearning?.course_name, currentLanguage) ||
    continueTitle;
  const continueSubtitle = continueLearning
    ? t('screens.home.continueLessonSubtitle', {
        number: continueLearning.lesson_number || '',
        subtitle:
          parseLocalized(continueLearning.lesson_subtitle, currentLanguage) ||
          continueTitle,
        duration:
          parseLocalized(continueLearning.duration_label, currentLanguage) ||
          '',
      })
    : '';
  const continueProgress = Number(continueLearning?.progress_percent ?? 0);
  const continueProgressLabel = continueLearning?.progress_label
    ? parseLocalized(continueLearning.progress_label, currentLanguage) ||
      t('screens.home.progressComplete', {percent: continueProgress})
    : t('screens.home.progressComplete', {percent: continueProgress});
  const continueThumb =
    continueLearning?.cover ||
    continueLearning?.course_cover ||
    continueLearning?.image ||
    continueLearning?.icon_url ||
    '';

  const handleContinueLearning = () => {
    if (!continueLearning) {
      return;
    }
    pushStackScreen(navigation, 'CourseDetialNew', {
      courseId: String(continueLearning.course_id),
      course_id: String(continueLearning.course_id),
      lessonId: String(continueLearning.lesson_id),
      lesson_id: String(continueLearning.lesson_id),
      coursetitle: continueCourseTitle,
    });
  };

  const handleTakeQuickQuiz = () => {
    if (!isLoggedIn) {
      pushStackScreen(navigation, 'NewLogin');
      return;
    }
    pushStackScreen(navigation, 'TestformNew', {
      is_quickquiz: '1',
      lessonName: 'Quick Quiz',
    });
  };

  const handleReviewMistakes = () => {
    if (!isLoggedIn) {
      pushStackScreen(navigation, 'NewLogin');
      return;
    }
    pushStackScreen(navigation, 'ReviewMistakes');
  };

  return (
    <ScreenWrapper
      paddingHorizontal={0}
      headerUnScrollable={() => (
        <View style={styles.headerContainer}>
          <View style={styles.headerSide}>
            <TabMoreMenu />
          </View>
          <View style={styles.logoCenterWrap}>
            <FadeInView>
              <ImageFast
                source={isDarkMode ? Images.newlogo : Images.landinglogo}
                style={styles.logo}
                resizeMode={'contain'}
              />
            </FadeInView>
          </View>
          <View style={styles.headerSideRight}>
            {!isLoggedIn ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => navigation.navigate('NewLogin')}
                style={styles.loginBtn}>
                <CustomText
                  label="screens.landing.login"
                  fontSize={14}
                  fontFamily={fonts.jakartaSemiBold}
                  color={colors.accent}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      )}>
      <ScrollView
        style={styles.pageScroll}
        contentContainerStyle={styles.pageScrollContent}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces>
        <View style={styles.container}>
          <FadeInView delay={80}>
            <View style={styles.heroBannerWrap}>
              <ImageBackground
                // source={Images.learnPrepareBanner}
                source={
                  heroBannerUri ? {uri: heroBannerUri} : undefined
                }
                style={styles.heroBanner}
                imageStyle={styles.heroBannerImage}
                resizeMode="cover">
                <View style={styles.heroContent}>
                  {/* <Text
                    style={styles.heroTitle}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    allowFontScaling={false}>
                    {t('screens.landing.heroTitle')}{' '}
                    <Text style={styles.heroTitleAccent}>
                      {t('screens.landing.heroTitleAccent')}
                    </Text>
                  </Text>
                  <CustomText
                    label="screens.landing.heroBody"
                    fontSize={9}
                    fontFamily={fonts.jakartaRegular}
                    color={colors.textMuted}
                    lineHeight={13}
                    marginTop={4}
                  />
                  <CustomText
                    label="screens.landing.exploreCourses"
                    fontSize={9}
                    fontFamily={fonts.jakartaSemiBold}
                    color={colors.textOnAccent}
                  /> */}
                  <Text
                    style={styles.heroTitle}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    allowFontScaling={false}>
                    {heroTitleText}
                  </Text>
                  <CustomText
                    label={heroSubtitleText}
                    removeTranslation
                    fontSize={9}
                    fontFamily={fonts.jakartaRegular}
                    color={colors.textMuted}
                    lineHeight={13}
                    marginTop={4}
                  />
                </View>
              </ImageBackground>
            </View>
          </FadeInView>

          <FadeInView delay={160}>
            <View style={styles.searchWrap}>
              <SearchInput
                placeholder={t('screens.landing.searchPlaceholder')}
                marginTop={20}
                value={search}
                onChangeText={setSearch}
              />
            </View>
            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
              contentContainerStyle={styles.chipsScrollContent}>
              {loadingCategories ? (
                <View style={styles.chipsLoader}>
                  <ActivityIndicator size="small" color={colors.accent} />
                </View>
              ) : (
                categoryChips.map(item => {
                  const selected = item.id === selectedCategoryId;
                  const chipLabel = item.labelKey
                    ? t(item.labelKey)
                    : item.label;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setSelectedCategoryId(item.id)}
                      style={[
                        styles.chip,
                        selected ? styles.chipSelected : styles.chipIdle,
                      ]}>
                      {!!item.icon && (
                        <ImageFast
                          source={{uri: item.icon}}
                          style={[
                            styles.chipIcon,
                            selected && styles.chipIconSelected,
                          ]}
                          resizeMode="contain"
                        />
                      )}
                      <Text
                        style={[
                          styles.chipLabel,
                          selected
                            ? styles.chipLabelSelected
                            : styles.chipLabelIdle,
                        ]}>
                        {chipLabel}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </FadeInView>

          {!isFilteredView && canShowContinueLearning ? (
            <FadeInView delay={220}>
              <View style={styles.continueSection}>
                <View style={styles.continueHeader}>
                  <CustomText
                    label="screens.landing.continueLearning"
                    fontFamily={fonts.jakartaBold}
                    fontSize={18}
                    color={colors.textPrimary}
                  />
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('Study')}>
                    <CustomText
                      label="screens.landing.viewAll"
                      fontFamily={fonts.jakartaSemiBold}
                      fontSize={13}
                      color={colors.accent}
                    />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  activeOpacity={0.92}
                  style={styles.continueCard}
                  onPress={handleContinueLearning}>
                  <ImageFast
                    source={
                      continueThumb
                        ? {uri: String(continueThumb)}
                        : Images.trendingpicture
                    }
                    style={styles.continueThumb}
                    resizeMode="cover"
                  />
                  <View style={styles.continueContent}>
                    <CustomText
                      label={continueCourseTitle}
                      fontSize={12}
                      fontFamily={fonts.jakartaBold}
                      color={colors.textPrimary}
                      lineHeight={15}
                      numberOfLines={1}
                      removeTranslation
                    />
                    {!!continueSubtitle && (
                      <CustomText
                        label={continueSubtitle}

                        fontSize={10}
                        fontFamily={fonts.jakartaRegular}
                        color={colors.textMuted}
                        marginTop={1}
                        lineHeight={12}
                        numberOfLines={1}
                        removeTranslation
                      />
                    )}
                    <View style={styles.continueProgressRow}>
                      <ProgressBar
                        progress={continueProgress}
                        trackStyle={styles.continueTrack}
                        fillStyle={styles.continueFill}
                      />
                      <CustomText
                        label={continueProgressLabel}
                        fontSize={9}
                        fontFamily={fonts.jakartaMedium}
                        color={colors.textMuted}
                        removeTranslation
                      />
                    </View>
                  </View>
                  <View style={styles.resumeBtn}>
                    <Icons
                      family="Ionicons"
                      name="play"
                      size={11}
                      color={colors.textOnAccent}
                    />
                    <CustomText
                      label="screens.landing.resume"
                      fontSize={11}
                      fontFamily={fonts.jakartaSemiBold}
                      color={colors.textOnAccent}
                    />
                  </View>
                </TouchableOpacity>
              </View>
            </FadeInView>
          ) : null}

          {!isFilteredView && showOwnedLearningSections ? (
            <FadeInView delay={230}>
              <View style={styles.quickSection}>
                <CustomText
                  label="screens.landing.quickPractice"
                  fontFamily={fonts.jakartaBold}
                  fontSize={18}
                  color={colors.textPrimary}
                  marginBottom={12}
                />
                <View style={styles.quickRow}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.quickCard}
                    onPress={handleTakeQuickQuiz}>
                    <View style={[styles.quickIconWrap, styles.quickIconBlue]}>
                      <ImageFast
                        source={Images.docs}
                        style={styles.quickIcon}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={styles.quickTextWrap}>
                      <CustomText
                        label="screens.landing.takeQuickQuiz"
                        fontSize={11}
                        fontFamily={fonts.jakartaBold}
                        color={colors.textPrimary}
                        lineHeight={14}
                        numberOfLines={2}
                      />
                      <CustomText
                        label="screens.landing.takeQuickQuizHint"
                        fontSize={9}
                        fontFamily={fonts.jakartaRegular}
                        color={colors.textMuted}
                        marginTop={2}
                        lineHeight={11}
                        numberOfLines={1}
                      />
                    </View>
                    <Icons
                      family="Ionicons"
                      name="chevron-forward"
                      size={14}
                      color={colors.accent}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.quickCard}
                    onPress={handleReviewMistakes}>
                    <View style={[styles.quickIconWrap, styles.quickIconOrange]}>
                      <Icons
                        family="MaterialCommunityIcons"
                        name="target"
                        size={16}
                        color="#E11D48"
                      />
                    </View>
                    <View style={styles.quickTextWrap}>
                      <CustomText
                        label="screens.landing.reviewMistakes"
                        fontSize={11}
                        fontFamily={fonts.jakartaBold}
                        color={colors.textPrimary}
                        lineHeight={14}
                        numberOfLines={2}
                      />
                      <CustomText
                        label="screens.landing.reviewMistakesHint"
                        fontSize={9}
                        fontFamily={fonts.jakartaRegular}
                        color={colors.textMuted}
                        marginTop={2}
                        lineHeight={11}
                        numberOfLines={1}
                      />
                    </View>
                    <Icons
                      family="Ionicons"
                      name="chevron-forward"
                      size={14}
                      color="#F59E0B"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </FadeInView>
          ) : null}

          {/* <FadeInView delay={240}>
            {!isFilteredView && <SpotlightFeatures />}
          </FadeInView> */}

          <FadeInView
            key={`courses-${selectedCategoryId}-${searchQuery}-${loadingCourses}`}
            delay={300}>
            {!isFilteredView && (
              <View style={styles.trendingContainer}>
                <CustomText
                  label="screens.landing.trendingCourses"
                  fontFamily={fonts.semiBold}
                  fontSize={20}
                  color={colors.textPrimary}
                  marginTop={10}
                />
              </View>
            )}
            {loadingCourses ? (
              <View style={styles.loaderWrap}>
                <ActivityIndicator size="large" color={colors.accent} />
              </View>
            ) : displayCourses.length === 0 ? (
              <CustomText
                label={
                  searchQuery
                    ? 'screens.landing.noCoursesFound'
                    : 'screens.landing.noCoursesAvailable'
                }
                fontFamily={fonts.jakartaRegular}
                fontSize={14}
                color={colors.textMuted}
                marginTop={16}
                marginRight={20}
              />
            ) : (
              <View style={styles.coursesList}>
                {displayCourses.map(item => (
                  <TrendingCard
                    key={item.id}
                    courseId={item.courseId}
                    cover={item.cover}
                    title={item.title}
                    subtitle={item.subtitle}
                    category={item.category}
                    tag={item.tag}
                    lessonCount={item.lessonCount}
                    questionCount={item.questionCount}
                    price={item.priceLabel}
                    priceRaw={item.price}
                    appleProductId={item.appleProductId}
                    googleProductId={item.googleProductId}
                    isPurchased={item.isPurchased}
                    isLoggedIn={isLoggedIn}
                    hasAudio={item.hasAudio}
                    hasVideo={item.hasVideo}
                  />
                ))}
              </View>
            )}
          </FadeInView>

          {!isFilteredView ? (
            <FadeInView delay={340}>
              <View style={styles.whySection}>
                <CustomText
                  label="screens.landing.whyLearn"
                  fontFamily={fonts.jakartaBold}
                  fontSize={18}
                  color={colors.textPrimary}
                  marginBottom={12}
                />
                <ScrollView
                  horizontal
                  nestedScrollEnabled
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.whyRow}>
                  {WHY_ITEMS.map(item => (
                    <View key={item.id} style={styles.whyCard}>
                      <View
                        style={[
                          styles.whyIconWrap,
                          {backgroundColor: item.tint},
                        ]}>
                        <Icons
                          family="Ionicons"
                          name={item.icon}
                          size={18}
                          color={item.color}
                        />
                      </View>
                      <CustomText
                        label={item.label}
                        fontSize={12}
                        fontFamily={fonts.jakartaBold}
                        color={colors.textPrimary}
                        marginTop={10}
                        lineHeight={15}
                        numberOfLines={1}
                      />
                      <CustomText
                        label={item.desc}
                        fontSize={10}
                        fontFamily={fonts.jakartaRegular}
                        color={colors.textMuted}
                        marginTop={4}
                        lineHeight={13}
                        numberOfLines={2}
                      />
                    </View>
                  ))}
                </ScrollView>
              </View>
            </FadeInView>
          ) : null}
        </View>
        {!isLoggedIn ? (
        <FadeInView delay={360} style={styles.subscribeContainer}>
          <CustomText
            label="screens.landing.subscribeTitle"
            fontFamily={fonts.semiBold}
            fontSize={30}
            color="white"
            marginTop={10}
            lineHeight={36}
            textAlign="center"
          />
          <CustomText
            label="screens.landing.subscribeBody"
            fontFamily={fonts.regular}
            fontSize={18}
            color="#E2DFFF"
            marginTop={10}
            lineHeight={28}
            textAlign="center"
          />
          <CustomInput
            placeholder={t('screens.landing.subscribeEmailPlaceholder')}
            placeholderTextColor="#FFFFFF99"
            marginTop={10}
            marginBottom={10}
            borderRadius={999}
            borderColor="#FFFFFF33"
            borderWidth={1}
            paddingHorizontal={10}
            backgroundColor="#239BDE"
          />
          <CustomButton
            title="screens.landing.subscribe"
            onPress={() => {}}
            marginTop={10}
            color={"#0298EF"}
            marginBottom={10}
            borderRadius={10}
            paddingHorizontal={10}
            backgroundColor="white"
          />
        </FadeInView>
        ) : null}
      </ScrollView>
    </ScreenWrapper>
  );
};

export default index;

const createLandingStyles = c =>
  StyleSheet.create({
    headerContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 15,
      paddingLeft: 20,
      paddingVertical: 10,
      width: '100%',
      backgroundColor: c.screenBg,
    },
    headerSide: {
      width: 44,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    headerSideRight: {
      minWidth: 62,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 4,
    },
    loginBtn: {
      borderWidth: 1,
      borderColor: c.accent,
      borderRadius: 9,
      paddingHorizontal: 10,
      paddingVertical: 2,
      backgroundColor: c.accentBg,
    },
    backIcon: {
      width: 24,
      height: 24,
    },
    logoCenterWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logo: {
      width: 102,
      height: 22,
    },
    pageScroll: {
      flex: 1,
      backgroundColor: c.screenBgAlt,
    },
    pageScrollContent: {
      paddingBottom: 40,
    },
    container: {
      backgroundColor: c.screenBgAlt,
      padding: 20,
      paddingRight: 0,
      paddingBottom: 32,
    },
    heroBannerWrap: {
      marginRight: 20,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: c.card,
    },
    heroBanner: {
      width: '100%',
      minHeight: 150,
      justifyContent: 'center',
    },
    heroBannerImage: {
      borderRadius: 16,
    },
    heroContent: {
      width: '70%',
      paddingTop: 14,
      paddingBottom: 14,
      paddingLeft: 12,
      paddingRight: 6,
    },
    heroTitle: {
      fontSize: 14,
      lineHeight: 18,
      fontFamily: fonts.jakartaExtraBold,
      color: c.textPrimary,
    },
    heroTitleAccent: {
      color: c.accent,
    },
    chipsScroll: {
      marginTop: 16,
      flexGrow: 0,
      flexShrink: 0,
      alignSelf: 'stretch',
    },
    chipsScrollContent: {
      paddingRight: 24,
      alignItems: 'center',
      flexGrow: 0,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 999,
      marginRight: 10,
      gap: 8,
    },
    chipSelected: {
      backgroundColor: c.accent,
      borderWidth: 1,
      borderColor: c.accent,
    },
    chipIdle: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    chipIcon: {
      width: 18,
      height: 18,
    },
    chipIconSelected: {
      tintColor: c.textOnAccent,
    },
    chipLabel: {
      fontSize: 10,
      fontFamily: fonts.jakartaSemiBold,
    },
    chipLabelSelected: {
      color: c.textOnAccent,
    },
    chipLabelIdle: {
      color: c.textPrimary,
    },
    chipsLoader: {
      paddingVertical: 10,
      paddingHorizontal: 4,
    },
    searchWrap: {
      position: 'relative',
      zIndex: 20,
      paddingRight: 20,
    },
    searchDropdown: {
      backgroundColor: c.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      marginTop: 8,
      overflow: 'hidden',
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
    searchDropdownScroll: {
      maxHeight: 280,
    },
    searchDropdownLoader: {
      paddingVertical: 20,
      alignItems: 'center',
    },
    searchResultItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
      gap: 12,
    },
    searchResultItemLast: {
      borderBottomWidth: 0,
    },
    searchResultImage: {
      width: 48,
      height: 48,
      borderRadius: 8,
    },
    searchResultText: {
      flex: 1,
    },
    continueSection: {
      marginTop: 22,
      marginRight: 20,
    },
    continueHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    continueCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: 14,
      paddingVertical: 8,
      paddingHorizontal: 10,
      gap: 8,
      borderWidth: 1,
      borderColor: c.border,
    },
    continueThumb: {
      width: 44,
      height: 44,
      borderRadius: 8,
      backgroundColor: c.cardMuted,
    },
    continueContent: {
      flex: 1,
      minWidth: 0,
      justifyContent: 'center',
    },
    continueProgressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    continueTrack: {
      flex: 1,
      marginTop: 0,
      height: 5,
      backgroundColor: c.progressTrack,
    },
    continueFill: {
      backgroundColor: c.accent,
    },
    resumeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: c.accent,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    quickSection: {
      marginTop: 22,
      marginRight: 20,
    },
    quickRow: {
      flexDirection: 'row',
      gap: 10,
    },
    quickCard: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: 14,
      paddingVertical: 10,
      paddingHorizontal: 10,
      gap: 8,
      borderWidth: 1,
      borderColor: c.border,
    },
    quickIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickIconBlue: {
      backgroundColor: c.accentBg,
    },
    quickIconOrange: {
      backgroundColor: c.cardMuted,
    },
    quickIcon: {
      width: 18,
      height: 18,
    },
    quickTextWrap: {
      flex: 1,
      minWidth: 0,
    },
    trendingContainer: {
      marginTop: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginRight: 20,
    },
    coursesList: {
      marginRight: 20,
      marginTop: 8,
    },
    loaderWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
      marginRight: 20,
    },
    whySection: {
      marginTop: 24,
      marginRight: 0,
      marginBottom: 8,
    },
    whyRow: {
      paddingRight: 20,
      gap: 10,
    },
    whyCard: {
      width: 148,
      backgroundColor: c.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      paddingVertical: 14,
      paddingHorizontal: 12,
    },
    whyIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    subscribeContainer: {
      marginTop: 10,
      padding: 30,
      backgroundColor: c.accent,
      marginHorizontal: 20,
      borderRadius: 32,
    },
  });
