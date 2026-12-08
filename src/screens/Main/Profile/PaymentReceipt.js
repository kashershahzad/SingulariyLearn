import {StyleSheet, View} from 'react-native';
import React, {useMemo} from 'react';
import {useRoute} from '@react-navigation/native';
import ScreenWrapper from '../../../components/ScreenWrapper';
import Header2 from '../DmvLicenses/Molecules/Header2';
import CustomText from '../../../components/CustomText';
import fonts from '../../../assets/fonts';
import ImageFast from '../../../components/ImageFast';
import {Images} from '../../../assets/images';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';
import {useTranslation} from 'react-i18next';

const PaymentReceipt = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const routeParams = useRoute().params ?? {};
  const payment = routeParams.payment ?? {};

  const styles = useThemedStyles(c =>
    StyleSheet.create({
      container: {
        flex: 1,
        backgroundColor: c.screenBg,
        padding: 20,
        paddingBottom: 28,
      },
      card: {
        backgroundColor: c.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.border,
        padding: 20,
      },
      courseHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
      },
      courseIconWrap: {
        width: 64,
        height: 64,
        borderRadius: 14,
        backgroundColor: c.iconBg,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      },
      courseIcon: {
        width: 64,
        height: 64,
        borderRadius: 14,
      },
      courseIconFallback: {
        width: 28,
        height: 28,
      },
      courseMeta: {
        flex: 1,
      },
      divider: {
        height: 1,
        backgroundColor: c.divider,
        marginVertical: 18,
      },
      amountWrap: {
        alignItems: 'center',
        marginBottom: 4,
      },
      row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 16,
        marginBottom: 14,
      },
      rowLabel: {
        flexShrink: 0,
      },
      rowValue: {
        flex: 1,
        alignItems: 'flex-end',
      },
    }),
  );

  const rows = useMemo(
    () =>
      [
        {
          label: t('screens.payments.receiptCourse'),
          value: payment.courseTitle || t('screens.payments.noValue'),
        },
        {
          label: t('screens.payments.instructor'),
          value: payment.instructor || t('screens.payments.noValue'),
        },
        {
          label: t('screens.payments.purchaseDate'),
          value: payment.date || t('screens.payments.noValue'),
        },
        {
          label: t('screens.payments.transactionId'),
          value: payment.transactionId || t('screens.payments.noValue'),
        },
        payment.purchaseId
          ? {
              label: t('screens.payments.purchaseId'),
              value: String(payment.purchaseId),
            }
          : null,
        payment.paymentMethod
          ? {
              label: t('screens.payments.paymentMethod'),
              value: String(payment.paymentMethod),
            }
          : null,
      ].filter(Boolean),
    [payment, t],
  );

  return (
    <ScreenWrapper
      scrollEnabled
      paddingHorizontal={0}
      headerUnScrollable={() => (
        <Header2 title="screens.payments.receiptHeader" />
      )}>
      <View style={styles.container}>
        <CustomText
          label="screens.payments.receiptTitle"
          fontSize={20}
          fontFamily={fonts.jakartaBold}
          color={colors.textPrimary}
        />
        <CustomText
          label="screens.payments.receiptSubtitle"
          fontSize={14}
          fontFamily={fonts.jakartaRegular}
          color={colors.textMuted}
          marginTop={4}
          marginBottom={16}
        />

        <View style={styles.card}>
          <View style={styles.courseHeader}>
            <View style={styles.courseIconWrap}>
              {payment.cover ? (
                <ImageFast
                  source={{uri: String(payment.cover)}}
                  style={styles.courseIcon}
                  resizeMode="cover"
                />
              ) : (
                <ImageFast
                  source={Images.book}
                  style={styles.courseIconFallback}
                  resizeMode="contain"
                />
              )}
            </View>
            <View style={styles.courseMeta}>
              <CustomText
                label={payment.courseTitle || t('screens.payments.noValue')}
                fontSize={17}
                fontFamily={fonts.jakartaBold}
                color={colors.textPrimary}
                removeTranslation
              />
              <CustomText
                label={payment.instructor || t('screens.payments.instructor')}
                fontSize={13}
                fontFamily={fonts.jakartaRegular}
                color={colors.textMuted}
                marginTop={4}
                removeTranslation
              />
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.amountWrap}>
            <CustomText
              label="screens.payments.amountPaid"
              fontSize={13}
              fontFamily={fonts.jakartaMedium}
              color={colors.textMuted}
              textAlign="center"
            />
            <CustomText
              label={payment.amount || t('screens.payments.noValue')}
              fontSize={32}
              fontFamily={fonts.jakartaExtraBold}
              color={colors.textPrimary}
              marginTop={6}
              textAlign="center"
              removeTranslation
            />
          </View>

          <View style={styles.divider} />

          <CustomText
            label="screens.payments.paymentDetails"
            fontSize={16}
            fontFamily={fonts.jakartaBold}
            color={colors.textPrimary}
            marginBottom={14}
          />

          {rows.map(row => (
            <View key={row.label} style={styles.row}>
              <View style={styles.rowLabel}>
                <CustomText
                  label={row.label}
                  fontSize={13}
                  fontFamily={fonts.jakartaMedium}
                  color={colors.textMuted}
                  removeTranslation
                />
              </View>
              <View style={styles.rowValue}>
                <CustomText
                  label={row.value}
                  fontSize={14}
                  fontFamily={fonts.jakartaSemiBold}
                  color={colors.textPrimary}
                  textAlign="right"
                  removeTranslation
                />
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScreenWrapper>
  );
};

export default PaymentReceipt;
