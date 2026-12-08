import {StyleSheet, View, TouchableOpacity} from 'react-native';
import React from 'react';
import {useTranslation} from 'react-i18next';
import ImageFast from '../../../components/ImageFast';
import {Images} from '../../../assets/images';
import CustomText from '../../../components/CustomText';
import fonts from '../../../assets/fonts';
import {useNavigation} from '@react-navigation/native';
import {pushStackScreen} from '../../../navigation/pushStackScreen';

const TrendingCard = ({
  courseId,
  cover,
  title = '',
  price = '',
  priceRaw,
  subtitle = '',
  lessonCount = 0,
  questionCount = 0,
  tag = '',
  appleProductId = '',
  googleProductId = '',
  isPurchased = false,
  isLoggedIn = false,
  compact = false,
}) => {
  const navigation = useNavigation();
  const {t} = useTranslation();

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

  const countValue = Number(questionCount) || Number(lessonCount) || 0;
  const countLabel = Number(questionCount)
    ? t('screens.landing.questionsCount', {count: countValue})
    : countValue
      ? t('screens.landing.lessonsCountMeta', {count: countValue})
      : '';
  const metaLabel = [countLabel, t('screens.landing.audioSupport')]
    .filter(Boolean)
    .join(' • ');

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={handleCardPress}
      style={[styles.wrapper, compact && styles.wrapperCompact]}>
      <View style={[styles.container, compact && styles.containerCompact]}>
        <View style={[styles.imageClip, compact && styles.imageClipCompact]}>
          <ImageFast
            source={cover ? {uri: String(cover)} : Images.trendingpicture}
            style={styles.image}
            resizeMode="cover"
          />
        </View>

        <View style={[styles.body, compact && styles.bodyCompact]}>
          <View style={[styles.titleBlock, compact && styles.titleBlockCompact]}>
            <CustomText
              label={title}
              fontFamily={fonts.jakartaBold}
              fontSize={compact ? 12 : 15}
              color="#1B1B24"
              lineHeight={compact ? 16 : 20}
              numberOfLines={2}
              removeTranslation
            />
          </View>

          <CustomText
            label={metaLabel || ' '}
            fontFamily={fonts.jakartaRegular}
            fontSize={compact ? 10 : 12}
            color="#8E94A3"
            marginTop={4}
            numberOfLines={1}
            removeTranslation
          />

          <View style={[styles.footer, compact && styles.footerCompact]}>
            <View style={compact ? styles.priceWrapCompact : styles.priceWrap}>
              <CustomText
                label={price || '$0.00'}
                fontFamily={fonts.jakartaBold}
                fontSize={compact ? 18 : 16}
                color="#1B1B24"
                numberOfLines={1}
                removeTranslation
              />
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleActionPress}
              style={[
                styles.actionBtn,
                compact && styles.actionBtnCompact,
                isPurchased ? styles.purchasedBtn : styles.viewBtn,
              ]}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
              <CustomText
                label={
                  isPurchased
                    ? 'screens.landing.purchased'
                    : 'screens.landing.viewCourse'
                }
                fontFamily={fonts.jakartaSemiBold}
                fontSize={compact ? 11 : 10}
                color={isPurchased ? '#0298EF' : '#FFFFFF'}
                numberOfLines={1}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default TrendingCard;

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 8,
    marginRight: 20,
  },
  wrapperCompact: {
    width: '48%',
    maxWidth: '48%',
    marginRight: 0,
    marginVertical: 0,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    overflow: 'hidden',
  },
  containerCompact: {
    width: '100%',
  },
  imageClip: {
    width: '100%',
    height: 120,
    backgroundColor: '#E8EEF5',
  },
  imageClipCompact: {
    height: 100,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  body: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 10,
  },
  bodyCompact: {
    paddingBottom: 12,
  },
  titleBlock: {
    minHeight: 32,
    justifyContent: 'flex-start',
  },
  titleBlockCompact: {
    minHeight: 32,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  footerCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 6,
    marginTop: 6,
  },
  priceWrap: {
    flex: 1,
    minWidth: 0,
    marginRight: 4,
  },
  priceWrapCompact: {
    width: '100%',
  },
  actionBtn: {
    minHeight: 30,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  actionBtnCompact: {
    width: '100%',
    minHeight: 34,
    paddingVertical: 8,
  },
  viewBtn: {
    backgroundColor: '#0298EF',
  },
  purchasedBtn: {
    borderWidth: 1,
    borderColor: '#0298EF',
    backgroundColor: '#EAF8FF',
  },
});
