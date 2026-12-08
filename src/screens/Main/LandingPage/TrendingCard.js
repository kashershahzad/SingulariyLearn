import {StyleSheet, View, TouchableOpacity, Text} from 'react-native';
import React from 'react';
import {useTranslation} from 'react-i18next';
import ImageFast from '../../../components/ImageFast';
import {Images} from '../../../assets/images';
import fonts from '../../../assets/fonts';
import Icons from '../../../components/Icons';
import {useNavigation} from '@react-navigation/native';
import {pushStackScreen} from '../../../navigation/pushStackScreen';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';

// Backend course covers are 1024x637
const COVER_ASPECT_RATIO = 1024 / 637;

const TrendingCard = ({
  courseId,
  cover,
  title = '',
  price = '',
  priceRaw,
  subtitle = '',
  category = '',
  lessonCount = 0,
  questionCount = 0,
  tag = '',
  appleProductId = '',
  googleProductId = '',
  isPurchased = false,
  isLoggedIn = false,
  hasAudio = false,
  hasVideo = false,
}) => {
  const navigation = useNavigation();
  const {t} = useTranslation();
  const {colors} = useTheme();
  const styles = useThemedStyles(c =>
    StyleSheet.create({
      wrapper: {
        width: '100%',
        marginBottom: 12,
      },
      container: {
        backgroundColor: c.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.border,
        padding: 12,
      },
      topRow: {
        flexDirection: 'row',
        alignItems: 'center',
      },
      imageClip: {
        width: 112,
        aspectRatio: COVER_ASPECT_RATIO,
        borderRadius: 12,
        backgroundColor: c.cardMuted,
        overflow: 'hidden',
        marginRight: 10,
      },
      image: {
        width: '100%',
        height: '100%',
      },
      body: {
        flex: 1,
        minWidth: 0,
        justifyContent: 'center',
        overflow: 'hidden',
      },
      title: {
        fontFamily: fonts.jakartaBold,
        fontSize: 13,
        lineHeight: 17,
        color: c.textPrimary,
      },
      metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        maxWidth: '100%',
      },
      metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 0,
      },
      metaItemFlex: {
        flexShrink: 1,
        minWidth: 0,
      },
      metaText: {
        fontFamily: fonts.jakartaMedium,
        fontSize: 10,
        lineHeight: 13,
        color: c.textSecondary,
        marginLeft: 3,
        flexShrink: 1,
      },
      metaDivider: {
        fontFamily: fonts.jakartaRegular,
        fontSize: 10,
        lineHeight: 13,
        color: c.textMuted,
        marginHorizontal: 5,
      },
      actionBtn: {
        marginTop: 12,
        backgroundColor: c.accent,
        borderRadius: 10,
        minHeight: 40,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      },
      actionText: {
        fontFamily: fonts.jakartaSemiBold,
        fontSize: 13,
        lineHeight: 16,
        color: c.textOnAccent,
      },
    }),
  );

  const courseParams = {
    courseId,
    course_id: courseId,
    title,
    subtitle,
    price: priceRaw ?? price,
    cover,
    tag,
    lessonCount,
    apple_product_id: appleProductId,
    google_product_id: googleProductId,
  };

  const handleCardPress = () => {
    pushStackScreen(navigation, 'CourseEnroll', courseParams);
  };

  const handleActionPress = () => {
    if (isPurchased || isLoggedIn) {
      handleCardPress();
      return;
    }

    navigation.navigate('NewLogin');
  };

  const countValue = Number(lessonCount) || Number(questionCount) || 0;
  const countLabel = countValue
    ? t('screens.landing.lessonsCountMeta', {count: countValue})
    : '';

  const mediaLabel =
    hasAudio && hasVideo
      ? t('screens.landing.audioVideoSupport')
      : hasVideo
        ? t('screens.landing.videoSupport')
        : hasAudio
          ? t('screens.landing.audioSupport')
          : '';
  const mediaIcon =
    hasVideo && !hasAudio
      ? 'videocam-outline'
      : hasAudio && hasVideo
        ? 'play-circle-outline'
        : 'volume-medium-outline';

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={handleCardPress}
      style={styles.wrapper}>
      <View style={styles.container}>
        <View style={styles.topRow}>
          <View style={styles.imageClip}>
            <ImageFast
              source={cover ? {uri: String(cover)} : Images.trendingpicture}
              style={styles.image}
              resizeMode="contain"
            />
          </View>

          <View style={styles.body}>
            <Text style={styles.title} numberOfLines={2}>
              {title}
            </Text>

            <View style={styles.metaRow}>
              {!!countLabel && (
                <View style={styles.metaItem}>
                  <Icons
                    family="Ionicons"
                    name="book-outline"
                    size={12}
                    color={colors.accent}
                  />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {countLabel}
                  </Text>
                </View>
              )}

              {!!countLabel && !!mediaLabel && (
                <Text style={styles.metaDivider}>|</Text>
              )}

              {!!mediaLabel && (
                <View style={[styles.metaItem, styles.metaItemFlex]}>
                  <Icons
                    family="Ionicons"
                    name={mediaIcon}
                    size={12}
                    color={colors.accent}
                  />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {mediaLabel}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleActionPress}
          style={styles.actionBtn}>
          <Text style={styles.actionText}>
            {t('screens.landing.viewCourse')}
          </Text>
          <Icons
            family="Ionicons"
            name="chevron-forward"
            size={14}
            color={colors.textOnAccent}
          />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

export default TrendingCard;
