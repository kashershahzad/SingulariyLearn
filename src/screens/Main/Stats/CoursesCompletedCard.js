import {StyleSheet, View} from 'react-native';
import React from 'react';
import {useTranslation} from 'react-i18next';

import CustomText from '../../../components/CustomText';
import Icons from '../../../components/Icons';
import fonts from '../../../assets/fonts';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';

const CoursesCompletedCard = ({count = 0, label}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const resolvedLabel = label || t('screens.stats.coursesCompleted');
  const styles = useThemedStyles(c =>
    StyleSheet.create({
      card: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: c.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.border,
        padding: 20,
        marginBottom: 16,
      },
      textCol: {
        flex: 1,
        paddingRight: 12,
      },
      iconWrap: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: c.accentBg,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 30,
      },
    }),
  );

  return (
    <View style={styles.card}>
      <View style={styles.textCol}>
        <CustomText
          label={resolvedLabel}
          fontSize={12}
          fontFamily={fonts.jakartaSemiBold}
          color={colors.textMuted}
          letterSpacing={0.8}
          removeTranslation
        />
        <CustomText
          label={String(count)}
          fontSize={40}
          fontFamily={fonts.jakartaBold}
          color={colors.accent}
          lineHeight={48}
          marginTop={8}
          removeTranslation
        />
      </View>
      <View style={styles.iconWrap}>
        <Icons family="Ionicons" name="school" size={22} color={colors.accent} />
      </View>
    </View>
  );
};

export default CoursesCompletedCard;
