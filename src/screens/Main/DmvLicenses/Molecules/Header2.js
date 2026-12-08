import {StyleSheet, View, Platform, TouchableOpacity} from 'react-native';
import React from 'react';
import CustomText from '../../../../components/CustomText';
import Icons from '../../../../components/Icons';
import fonts from '../../../../assets/fonts';
import CustomHorizontalLine from '../../../../components/CustomHorizontalLine';
import {useNavigation} from '@react-navigation/native';
import {useTheme} from '../../../../theme/useTheme';
import {safeGoBack} from '../../../../navigation/useAndroidBackHandler';

const SIDE_WIDTH = 44;

const Header2 = ({
  title,
  line,
  hideBack = false,
  titleRemoveTranslation = false,
  onBackPress,
  rightLabel,
  rightLabelColor,
  rightElement,
  leftElement,
}) => {
  const navigation = useNavigation();
  const {colors, isDarkMode} = useTheme();
  const backIconColor = isDarkMode ? '#FFFFFF' : '#1B1B24';

  const handleBack = () => {
    if (typeof onBackPress === 'function') {
      onBackPress();
      return;
    }
    safeGoBack(navigation);
  };

  return (
    <>
      <View style={styles.container}>
        {leftElement ? (
          <View style={styles.headerSide}>{leftElement}</View>
        ) : !hideBack ? (
          <View style={styles.headerSide}>
            <TouchableOpacity
              onPress={handleBack}
              hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
              activeOpacity={0.7}
              style={styles.icon}>
              <Icons
                family="Ionicons"
                name="chevron-back"
                size={26}
                color={backIconColor}
              />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.headerSide} />
        )}
        <View style={styles.titleContainer}>
          <CustomText
            fontSize={16}
            fontFamily={fonts.jakartaSemiBold}
            color={colors.headerTitle}
            label={title}
            removeTranslation={titleRemoveTranslation}
            style={styles.titleText}
            textAlign={'center'}
            numberOfLines={2}
          />
        </View>
        <View style={[styles.headerSide, styles.headerSideRight]}>
          {rightElement ? (
            rightElement
          ) : rightLabel ? (
            <CustomText
              fontSize={15}
              fontFamily={fonts.jakartaSemiBold}
              color={rightLabelColor || colors.accent}
              label={rightLabel}
              removeTranslation
              numberOfLines={1}
            />
          ) : null}
        </View>
      </View>
      {line ? <CustomHorizontalLine height={1} /> : null}
    </>
  );
};

export default Header2;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Platform.OS === 'android' ? 8 : 0,
    marginBottom: 15,
    paddingHorizontal: 15,
    width: '100%',
  },
  headerSide: {
    minWidth: SIDE_WIDTH,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerSideRight: {
    alignItems: 'flex-end',
    minWidth: 64,
  },
  icon: {
    height: 28,
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    textAlign: 'center',
  },
});
