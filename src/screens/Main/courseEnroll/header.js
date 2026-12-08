import {StyleSheet, View, TouchableOpacity} from 'react-native';
import React from 'react';
import CustomText from '../../../components/CustomText';
import Icons from '../../../components/Icons';
import fonts from '../../../assets/fonts';
import {useNavigation} from '@react-navigation/native';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';

const Header = ({title = 'screens.checkout.header', removeTranslation = false}) => {
  const navigation = useNavigation();
  const {colors, isDarkMode} = useTheme();
  const backIconColor = isDarkMode ? '#FFFFFF' : '#1B1B24';
  const styles = useThemedStyles(c =>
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
      logoCenterWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
      },
      logo: {
        width: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
      },
    }),
  );

  return (
    <View style={styles.headerContainer}>
      <View style={styles.headerSide}>
        <TouchableOpacity
          activeOpacity={0.7}
          hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
          style={styles.logo}
          onPress={() => {
            navigation.goBack();
          }}>
          <Icons
            family="Ionicons"
            name="chevron-back"
            size={26}
            color={backIconColor}
          />
        </TouchableOpacity>
      </View>
      <View style={styles.logoCenterWrap}>
        <CustomText
          label={title}
          fontFamily={fonts.jakartaBold}
          fontSize={18}
          color={colors.textPrimary}
          removeTranslation={removeTranslation}
        />
      </View>
      <View style={styles.headerSide} />
    </View>
  );
};

export default Header;
