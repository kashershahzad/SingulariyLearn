import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import React, {useCallback, useEffect, useState} from 'react';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import ScreenWrapper from '../../../components/ScreenWrapper';
import Header from './header';
import VideoPlayer from '../../../components/VideoPlayer';
import CustomText from '../../../components/CustomText';
import CustomButton from '../../../components/CustomButton';
import fonts from '../../../assets/fonts';
import ImageFast from '../../../components/ImageFast';
import {Images} from '../../../assets/images';
import Icons from '../../../components/Icons';
import {ApiRequest} from '../../../services/ApiRequest';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';

const COURSE_META_CHIPS = [
  {id: 'duration', source: Images.duration, label: '12.5 Hours'},
  {id: 'level', source: Images.level, label: 'Advanced Level'},
  {id: 'language', source: Images.language, label: 'English'},
];

const MASTER_ITEMS = [
  {
    id: 'master-1',
    label: 'Non-linear narrative sequencing and visual pacing',
  },
  {
    id: 'master-2',
    label: 'Advanced color grading as a psychological tool',
  },
  {
    id: 'master-3',
    label: 'Dynamic blocking and lens selection strategies',
  },
];

const LESSON_ACTIONS = [
  {id: 'study', label: 'screens.courseEnroll.study'},
  {id: 'practice', label: 'screens.courseEnroll.practice'},
  {id: 'mockup', label: 'screens.courseEnroll.mockup'},
];

const hasTruthyFlag = value =>
  value === true || value === 1 || value === '1';

const getLessonActions = lesson =>
  LESSON_ACTIONS.filter(action => {
    if (action.id === 'practice') {
      return hasTruthyFlag(
        lesson?.has_practice_test ??
          lesson?.enable_practice_test ??
          lesson?.practice_test_enabled,
      );
    }
    if (action.id === 'mockup') {
      return hasTruthyFlag(
        lesson?.has_mock_test ??
          lesson?.enable_mock_test ??
          lesson?.mock_test_enabled,
      );
    }
    return true;
  });

const parseLocalized = (value, lang) => {
  if (!value) {
    return '';
  }

  if (typeof value === 'object') {
    return value[lang] || value.en || '';
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed[lang] || parsed.en || '';
      }
      return value;
    } catch {
      return value;
    }
  }

  return String(value);
};

const hasCourseAccess = course =>
  course?.user_has_access === true ||
  course?.user_has_access === 1 ||
  course?.user_has_access === '1' ||
  course?.user_purchased === true ||
  course?.user_purchased === 1 ||
  course?.user_purchased === '1';

const CourseEnroll = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const styles = useThemedStyles(createCourseEnrollStyles);
  const [expandedLessonId, setExpandedLessonId] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loadingLessons, setLoadingLessons] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  const navigation = useNavigation();
  const route = useRoute();
  const token = useSelector(state => state.authConfig.token);
  const currentLanguage = useSelector(state => state.language.language);
  const userData = useSelector(state => state.users.userData);
  const defaultPermitId = userData?.purchase?.[0]?.permit?.id || '1';

  const {
    courseId,
    course_id,
    title,
    subtitle,
    price,
    tag,
    cover,
    lessonCount,
    apple_product_id,
    appleProductId: routeAppleProductId,
    google_product_id,
    googleProductId: routeGoogleProductId,
  } = route.params ?? {};

  const activeCourseId = course_id || courseId;
  const [appleProductId, setAppleProductId] = useState(
    String(apple_product_id || routeAppleProductId || '').trim(),
  );
  const [googleProductId, setGoogleProductId] = useState(
    String(google_product_id || routeGoogleProductId || '').trim(),
  );
  const formattedPrice =
    price !== undefined && price !== null && price !== ''
      ? `$${Number(price).toFixed(2)}`
      : null;

  const fetchLessons = useCallback(async () => {
    if (!activeCourseId) {
      setLessons([]);
      setHasAccess(false);
      return;
    }

    setLoadingLessons(true);
    try {
      const lessonRequest = {
        type: 'get_data',
        table_name: 'lesson',
        course_id: activeCourseId,
        limit: '100',
      };

      if (token) {
        lessonRequest.user_id = token;
      }

      const requests = [ApiRequest(lessonRequest)];

      if (token) {
        requests.push(
          ApiRequest({
            type: 'get_data',
            table_name: 'courses',
            for_user: '1',
            user_id: token,
            limit: '100',
          }),
        );
      }

      const [lessonsResponse, coursesResponse] = await Promise.all(requests);

      let userHasAccess = false;

      if (coursesResponse) {
        const courseRow = (coursesResponse?.data?.data ?? []).find(
          item => String(item.id) === String(activeCourseId),
        );
        userHasAccess = hasCourseAccess(courseRow);
        setHasAccess(userHasAccess);
        if (courseRow) {
          setAppleProductId(String(courseRow.apple_product_id || '').trim());
          setGoogleProductId(String(courseRow.google_product_id || '').trim());
        }
      } else {
        setHasAccess(false);
      }

      if (lessonsResponse?.status === 200) {
        const rawLessons = lessonsResponse.data?.data ?? [];
        const lessonLangDebug = rawLessons.map(item => {
          let nameObj = item.name;
          if (typeof nameObj === 'string') {
            try {
              nameObj = JSON.parse(nameObj);
            } catch {
              nameObj = {en: nameObj};
            }
          }
          const en = nameObj?.en || '';
          const ur = nameObj?.ur || '';
          return {
            id: item.id,
            en,
            ur,
            urEmpty: !String(ur).trim(),
            parsedTitle: parseLocalized(item.name, currentLanguage),
            rawName: item.name,
            rawShortDesc: item.short_desc,
          };
        });
        console.log(
          'lesson API translation check (courseEnroll)',
          JSON.stringify(
            {
              currentLanguage,
              courseId: activeCourseId,
              count: rawLessons.length,
              missingUrduCount: lessonLangDebug.filter(l => l.urEmpty).length,
              lessons: lessonLangDebug,
            },
            null,
            2,
          ),
        );
        const mappedLessons = rawLessons.map(item => ({
          id: String(item.id),
          title: parseLocalized(item.name, currentLanguage),
          subtitle: parseLocalized(item.short_desc, currentLanguage),
          has_practice_test: item.has_practice_test,
          enable_practice_test: item.enable_practice_test,
          practice_test_enabled: item.practice_test_enabled,
          has_mock_test: item.has_mock_test,
          enable_mock_test: item.enable_mock_test,
          mock_test_enabled: item.mock_test_enabled,
          timer:
            item.question_timer ??
            item.timer ??
            item.time_limit ??
            item.mock_timer ??
            item.test_timer ??
            item.duration ??
            null,
        }));
        setLessons(mappedLessons);
        if (mappedLessons.length > 0 && !userHasAccess) {
          setExpandedLessonId(mappedLessons[0].id);
        } else {
          setExpandedLessonId(null);
        }
      } else {
        setLessons([]);
      }
    } catch {
      setLessons([]);
      setHasAccess(false);
    } finally {
      setLoadingLessons(false);
    }
  }, [token, activeCourseId, currentLanguage]);

  useEffect(() => {
    fetchLessons();
  }, [fetchLessons]);

  const displayLessonCount = lessons.length || lessonCount || 0;

  const handleEnrollPress = () => {
    if (!token) {
      navigation.navigate('NewLogin');
      return;
    }

    navigation.navigate('CourseCheckout', {
      courseId: activeCourseId,
      course_id: activeCourseId,
      title,
      subtitle,
      price,
      cover,
      tag,
      lessonCount: displayLessonCount,
      apple_product_id: appleProductId,
      google_product_id: googleProductId,
    });
  };

  const handleToggleLesson = lessonId => {
    setExpandedLessonId(prev => (prev === lessonId ? null : lessonId));
  };

  const openLesson = lesson => {
    navigation.navigate('CourseDetialNew', {
      courseId: activeCourseId,
      course_id: activeCourseId,
      lessonId: lesson.id,
      lesson_id: lesson.id,
      coursetitle: title,
      lessonName: lesson.title,
    });
  };

  const handleLessonPress = lesson => {
    if (hasAccess) {
      openLesson(lesson);
      return;
    }

    handleToggleLesson(lesson.id);
  };

  const handleLessonAction = (lesson, actionId) => {
    if (!hasAccess) {
      handleEnrollPress();
      return;
    }

    if (actionId === 'study') {
      navigation.navigate('CourseDetialNew', {
        courseId: activeCourseId,
        course_id: activeCourseId,
        lessonId: lesson.id,
        lesson_id: lesson.id,
        coursetitle: title,
      });
      return;
    }

    if (actionId === 'practice') {
      navigation.navigate('TestformNew', {
        lessonId: lesson.id,
        lessonName: lesson.title,
        course_id: activeCourseId,
        courseId: activeCourseId,
        permit_id: defaultPermitId,
      });
      return;
    }

    if (actionId === 'mockup') {
      navigation.navigate('TestformNew', {
        course_id: activeCourseId,
        courseId: activeCourseId,
        permit_id: defaultPermitId,
        is_mockup: 1,
        lessonId: lesson.id,
        lessonName: lesson.title,
        timer: lesson.timer,
      });
    }
  };

  return (
    <ScreenWrapper
      headerUnScrollable={() => (
        <Header
          title={
            hasAccess
              ? title || 'screens.courseEnroll.courseHeader'
              : 'screens.checkout.header'
          }
          removeTranslation={hasAccess && Boolean(title)}
        />
      )}
      footerUnScrollable={
        loadingLessons
          ? () => (
              <View style={[styles.footerWrap, styles.footerLoader]}>
                <ActivityIndicator size="large" color={colors.accent} />
              </View>
            )
          : hasAccess
            ? undefined
            : () => (
                <View style={styles.footerWrap}>
                  <CustomButton
                    title={
                      formattedPrice
                        ? t('screens.courseEnroll.enrollNowWithPrice', {
                            price: formattedPrice,
                          })
                        : t('screens.courseEnroll.enrollNow')
                    }
                    color={colors.textOnAccent}
                    backgroundColor={colors.accent}
                    borderRadius={999}
                    height={68}
                    fontSize={18}
                    onPress={handleEnrollPress}
                  />
                </View>
              )
      }
      paddingHorizontal={0}>
      <ScrollView
        style={styles.pageScroll}
        contentContainerStyle={styles.pageScrollContent}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces>
        <View style={styles.container}>
          {cover ? (
            <ImageFast
              source={{uri: cover}}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <VideoPlayer
              source={require('../../../assets/images/babel.config.mp4')}
              style={styles.videoWrapper}
            />
          )}
          <CustomText
            label={title || t('screens.courseEnroll.fallbackTitle')}
            removeTranslation
            fontFamily={fonts.jakartaSemiBold}
            fontSize={32}
            color={colors.textPrimary}
            marginTop={20}
          />

          <CustomText
            label={subtitle || t('screens.courseEnroll.fallbackSubtitle')}
            removeTranslation
            fontFamily={fonts.jakartaRegular}
            fontSize={16}
            color={colors.textSecondary}
            marginTop={10}
          />

          <View style={styles.curriculumHeaderRow}>
            <CustomText
              label="screens.courseEnroll.curriculum"
              fontFamily={fonts.jakartaExtraBold}
              fontSize={24}
              color={colors.textPrimary}
            />
            <CustomText
              label={t('screens.courseEnroll.lessonsCount', {
                count: String(displayLessonCount).padStart(2, '0'),
              })}
              removeTranslation
              fontFamily={fonts.jakartaBold}
              fontSize={14}
              color={colors.textMuted}
            />
          </View>

          {loadingLessons ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color={colors.accent} />
            </View>
          ) : lessons.length === 0 ? (
            <CustomText
              label="screens.courseEnroll.noLessons"
              fontFamily={fonts.jakartaRegular}
              fontSize={14}
              color={colors.textMuted}
              marginTop={16}
            />
          ) : (
            <View style={styles.curriculumList}>
              {lessons.map((lesson, index) => {
                const isExpanded = expandedLessonId === lesson.id;
                const indexLabel = String(index + 1).padStart(2, '0');
                const isLocked = !hasAccess;

                return (
                  <Pressable
                    key={lesson.id}
                    onPress={() => handleLessonPress(lesson)}
                    style={[
                      styles.curriculumCard,
                      isExpanded && !hasAccess && styles.curriculumCardActive,
                    ]}>
                    <View style={styles.curriculumHeader}>
                      <View style={styles.curriculumLeft}>
                        <View style={styles.indexBadge}>
                          <CustomText
                            label={indexLabel}
                            fontFamily={fonts.jakartaBold}
                            fontSize={16}
                            color={colors.textOnAccent}
                            removeTranslation
                          />
                        </View>
                        <View style={styles.curriculumTextWrap}>
                          <CustomText
                            label={lesson.title}
                            fontFamily={fonts.jakartaBold}
                            fontSize={18}
                            color={colors.textPrimary}
                            removeTranslation
                          />
                          {!!lesson.subtitle && (
                            <CustomText
                              label={lesson.subtitle}
                              fontFamily={fonts.jakartaRegular}
                              fontSize={14}
                              color={colors.textSecondary}
                              removeTranslation
                            />
                          )}
                        </View>
                      </View>
                      <Icons
                        family="Ionicons"
                        name={
                          hasAccess
                            ? 'chevron-forward'
                            : isExpanded
                              ? 'chevron-up'
                              : 'chevron-down'
                        }
                        size={26}
                        color={
                          hasAccess || isExpanded
                            ? colors.accent
                            : colors.textSecondary
                        }
                      />
                    </View>

                    {isExpanded && !hasAccess && (
                      <View style={styles.lessonList}>
                        {getLessonActions(lesson).map(action => (
                          <Pressable
                            key={`${lesson.id}-${action.id}`}
                            style={styles.lessonRow}
                            onPress={() =>
                              handleLessonAction(lesson, action.id)
                            }>
                            <CustomText
                              label={action.label}
                              fontFamily={fonts.jakartaRegular}
                              fontSize={16}
                              color={
                                isLocked ? colors.textMuted : colors.textPrimary
                              }
                            />
                            {isLocked ? (
                              <Icons
                                family="Ionicons"
                                name="lock-closed-outline"
                                size={22}
                                color={colors.textMuted}
                              />
                            ) : null}
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
};

export default CourseEnroll;

const createCourseEnrollStyles = c =>
  StyleSheet.create({
    pageScroll: {
      flex: 1,
      backgroundColor: c.screenBgAlt,
    },
    pageScrollContent: {
      flexGrow: 1,
      paddingBottom: 40,
    },
    container: {
      backgroundColor: c.screenBgAlt,
      paddingHorizontal: 16,
      paddingBottom: 0,
    },
    videoWrapper: {
      marginTop: 20,
    },
    coverImage: {
      width: '100%',
      height: 220,
      borderRadius: 12,
      marginTop: 20,
    },
    footerWrap: {
      backgroundColor: c.screenBg,
      paddingHorizontal: 16,
      paddingVertical: 20,
    },
    footerLoader: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 68,
    },
    curriculumHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 20,
    },
    loaderWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
    },
    curriculumList: {
      marginTop: 16,
      gap: 14,
      marginBottom: 30,
    },
    curriculumCard: {
      backgroundColor: c.card,
      borderRadius: 22,
      paddingHorizontal: 16,
      paddingVertical: 20,
    },
    curriculumCardActive: {
      backgroundColor: c.lessonItemBg,
      borderWidth: 1,
      borderColor: c.border,
    },
    curriculumHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    curriculumLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      flex: 1,
    },
    indexBadge: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    curriculumTextWrap: {
      flex: 1,
      gap: 2,
    },
    lessonList: {
      marginTop: 16,
      gap: 12,
      paddingLeft: 74,
    },
    lessonRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
  });
