import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {useEffect, useMemo, useState} from 'react';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import ScreenWrapper from '../../../components/ScreenWrapper';
import Header from './header';
import fonts from '../../../assets/fonts';
import CustomText from '../../../components/CustomText';
import {Images} from '../../../assets/images';
import ImageFast from '../../../components/ImageFast';
import CustomHorizontalLine from '../../../components/CustomHorizontalLine';
import CustomButton from '../../../components/CustomButton';
import {useNavigation, useRoute} from '@react-navigation/native';
import {ApiRequest} from '../../../services/ApiRequest';
import {payWithApple, payWithStripe} from '../../../utils/coursePayment';

const formatMoney = value => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return '$0.00';
  }
  return `$${amount.toFixed(2)}`;
};

/**
 * Live API shapes tested:
 * invalid: { result:false, valid:false, message:"Promo code not found", data:[] }
 * missing: { result:false, valid:false, message:"promo code is required", data:[] }
 * success: valid/result true + discount/final fields on data object or body
 */
const parsePromoCheckResponse = (response, originalAmount) => {
  const body = response?.data || {};
  const isValid = body.valid === true || (body.result === true && body.valid !== false);
  const rawData = body.data;
  const payload = Array.isArray(rawData)
    ? rawData[0]
    : rawData && typeof rawData === 'object'
      ? rawData
      : {};
  const source =
    payload && Object.keys(payload).length ? payload : body;

  if (!isValid) {
    return {
      ok: false,
      message: body.message || 'Invalid promo code',
    };
  }

  let discount = Number(
    source.discount_amount ??
      source.discounted_amount ??
      source.discount_value ??
      source.amount_off ??
      source.discount ??
      body.discount_amount ??
      body.discount ??
      NaN,
  );

  let finalAmount = Number(
    source.final_amount ??
      source.new_amount ??
      source.payable_amount ??
      source.amount_after_discount ??
      source.total_after_discount ??
      body.final_amount ??
      NaN,
  );

  const percent = Number(
    source.discount_percent ??
      source.percent ??
      source.percentage ??
      body.discount_percent ??
      NaN,
  );

  const type = String(
    source.discount_type || source.type || body.discount_type || '',
  ).toLowerCase();

  if ((!Number.isFinite(discount) || discount <= 0) && Number.isFinite(percent) && percent > 0) {
    discount =
      type === 'fixed' || type === 'flat'
        ? percent
        : (originalAmount * percent) / 100;
  }

  if ((!Number.isFinite(discount) || discount < 0) && Number.isFinite(finalAmount)) {
    discount = Math.max(0, originalAmount - finalAmount);
  }

  if (!Number.isFinite(discount) || discount < 0) {
    discount = 0;
  }

  discount = Math.min(discount, originalAmount);

  if (!Number.isFinite(finalAmount)) {
    finalAmount = Math.max(0, originalAmount - discount);
  }

  finalAmount = Math.max(0, Math.min(originalAmount, finalAmount));

  // Valid code with no usable money fields still counts as applied (0 off)
  return {
    ok: true,
    discount,
    finalAmount,
    message: body.message || 'Promo code applied',
    code: String(source.code || body.code || '').trim(),
  };
};

const CourseCheckout = () => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  const token = useSelector(state => state.authConfig.token);
  const userData = useSelector(state => state.users.userData);
  const [currentStep, setCurrentStep] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [promoSuccess, setPromoSuccess] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);

  const {
    courseId,
    course_id,
    title,
    subtitle,
    price,
    cover,
    tag,
    lessonCount,
    apple_product_id,
    appleProductId,
    google_product_id,
    googleProductId,
  } = route.params ?? {};

  const [activeAppleProductId, setActiveAppleProductId] = useState(
    String(apple_product_id || appleProductId || '').trim(),
  );
  const activeGoogleProductId = String(
    google_product_id || googleProductId || '',
  ).trim();

  const activeCourseId = course_id || courseId;
  const baseCoursePrice = Number(price) || 0;

  useEffect(() => {
    if (Platform.OS !== 'ios' || activeAppleProductId || !activeCourseId) {
      return;
    }

    let cancelled = false;

    const fetchAppleProductId = async () => {
      try {
        const response = await ApiRequest({
          type: 'get_data',
          table_name: 'courses',
          for_user: '1',
          user_id: token,
          limit: '100',
        });
        const courseRow = (response?.data?.data ?? []).find(
          item => String(item.id) === String(activeCourseId),
        );

        if (!cancelled && courseRow?.apple_product_id) {
          setActiveAppleProductId(String(courseRow.apple_product_id).trim());
        }
      } catch (error) {
        console.log('Apple product id fetch error:', error);
      }
    };

    fetchAppleProductId();

    return () => {
      cancelled = true;
    };
  }, [activeAppleProductId, activeCourseId, token]);

  const courseInfo = useMemo(() => {
    const coursePrice = baseCoursePrice;
    const discount = Math.min(
      Math.max(0, Number(appliedPromo?.discount) || 0),
      coursePrice,
    );
    const fee = 0;
    const total = Math.max(0, coursePrice - discount + fee);

    return {
      title: title || t('screens.checkout.fallbackCourseTitle'),
      subtitle: subtitle || '',
      cover,
      tag: tag || '',
      lessonCount: lessonCount || 0,
      coursePrice,
      discount,
      fee,
      total,
      promoCode: appliedPromo?.code || '',
      formattedCoursePrice: formatMoney(coursePrice),
      formattedDiscount: formatMoney(discount),
      formattedFee: formatMoney(fee),
      formattedTotal: formatMoney(total),
    };
  }, [
    title,
    subtitle,
    baseCoursePrice,
    cover,
    tag,
    lessonCount,
    appliedPromo,
    t,
  ]);

  const clearAppliedPromo = () => {
    console.log('[PROMO] clearAppliedPromo');
    setAppliedPromo(null);
    setPromoSuccess('');
    setPromoError('');
  };

  const handleApplyPromo = async () => {
    const code = String(promoInput || '').trim();
    console.log('[PROMO] Apply pressed', {
      code,
      baseCoursePrice,
      course_id: activeCourseId,
      user_id: token,
    });

    if (!code) {
      console.log('[PROMO] Empty code — blocked');
      setPromoError(t('screens.checkout.promoRequired'));
      setPromoSuccess('');
      return;
    }

    if (!token) {
      console.log('[PROMO] No user token — blocked');
      setPromoError(t('screens.checkout.promoLoginRequired'));
      setPromoSuccess('');
      return;
    }

    setPromoLoading(true);
    setPromoError('');
    setPromoSuccess('');

    const requestBody = {
      type: 'check_promo_code',
      code,
      amount: baseCoursePrice,
      course_id: activeCourseId,
      user_id: token,
    };
    console.log('[PROMO] check_promo_code REQUEST', requestBody);

    try {
      const response = await ApiRequest(requestBody);
      console.log('[PROMO] check_promo_code RAW RESPONSE', {
        status: response?.status,
        data: response?.data,
      });

      const parsed = parsePromoCheckResponse(response, baseCoursePrice);
      console.log('[PROMO] check_promo_code PARSED', parsed);

      if (!parsed.ok) {
        console.log('[PROMO] Invalid promo', parsed.message);
        clearAppliedPromo();
        setPromoError(
          parsed.message || t('screens.checkout.promoInvalid'),
        );
        return;
      }

      const nextPromo = {
        code: (parsed.code || code).toUpperCase(),
        discount: parsed.discount,
        finalAmount: parsed.finalAmount,
      };
      console.log('[PROMO] Applied successfully', nextPromo);
      setAppliedPromo(nextPromo);
      setPromoSuccess(
        parsed.message || t('screens.checkout.promoApplied'),
      );
      setPromoError('');
    } catch (error) {
      console.log('[PROMO] check_promo_code ERROR', error);
      clearAppliedPromo();
      setPromoError(t('screens.checkout.promoFailed'));
    } finally {
      console.log('[PROMO] Apply finished');
      setPromoLoading(false);
    }
  };

  const getIapErrorMessage = error => {
    if (error?.code === 'MISSING_APPLE_PRODUCT_ID') {
      return t('screens.checkout.missingAppleProduct');
    }
    return error?.message || t('screens.checkout.unableToComplete');
  };

  const completePayment = async ({
    paymentId,
    paymentMethod,
    receipt,
    productId,
  }) => {
    const body = {
      type: 'add_data',
      table_name: 'purchases',
      pi_id: paymentId,
      course_id: activeCourseId,
      amount: courseInfo.total,
      user_id: token,
      payment_method: paymentMethod,
    };

    if (courseInfo.promoCode) {
      body.promo_code = courseInfo.promoCode;
      body.discount = courseInfo.discount;
    }

    if (receipt) {
      body.receipt = receipt;
    }
    if (productId) {
      body.product_id = productId;
    }

    console.log('[PROMO] purchase REQUEST', body);
    const response = await ApiRequest(body);
    console.log('[PROMO] purchase RESPONSE', {
      status: response?.status,
      data: response?.data,
    });

    if (
      response?.data?.message === 'Added Successfully' ||
      response?.status === 200
    ) {
      console.log('[PROMO] purchase saved', {
        promoCode: courseInfo.promoCode,
        discount: courseInfo.discount,
        total: courseInfo.total,
      });
      setReceiptData({
        paymentId,
        purchaseId: response.data?.id,
        amount: courseInfo.formattedTotal,
        paymentMethod:
          paymentMethod === 'apple_iap'
            ? t('screens.checkout.paymentMethodApple')
            : paymentMethod === 'promo'
              ? t('screens.checkout.paymentMethodPromo')
              : t('screens.checkout.paymentMethodStripe'),
        message: response.data?.message || t('screens.checkout.paymentConfirmed'),
        time: new Date().toISOString().split('T')[0],
        userName: userData?.name || '',
        raw: response.data,
      });
      setCurrentStep(1);
      return;
    }

    Alert.alert(t('screens.checkout.errorTitle'), t('screens.checkout.paymentFailed'));
  };

  const onCheckoutPress = async () => {
    if (currentStep === 1) {
      navigation.goBack();
      return;
    }

    if (refreshing) {
      return;
    }

    console.log('[PROMO] Buy pressed', {
      promoCode: courseInfo.promoCode,
      discount: courseInfo.discount,
      coursePrice: courseInfo.coursePrice,
      total: courseInfo.total,
      platform: Platform.OS,
    });

    setRefreshing(true);

    try {
      let result;

      // 100% promo / zero total — skip store payment
      if (courseInfo.total <= 0) {
        result = {
          paymentId: `promo_${courseInfo.promoCode || 'free'}_${Date.now()}`,
          paymentMethod: 'promo',
        };
        console.log('[PROMO] Zero total — skipping payment', result);
      } else if (Platform.OS === 'ios') {
        if (!activeAppleProductId) {
          Alert.alert(
            t('screens.checkout.errorTitle'),
            t('screens.checkout.missingAppleProduct'),
          );
          return;
        }

        console.log('[PROMO] Starting Apple IAP', {
          appleProductId: activeAppleProductId,
          chargedAmountNote: 'App Store product price (not promo total)',
          displayTotal: courseInfo.total,
        });
        result = await payWithApple({
          appleProductId: activeAppleProductId,
        });
      } else {
        void activeGoogleProductId;
        console.log('[PROMO] Starting Stripe', {amount: courseInfo.total});
        result = await payWithStripe(courseInfo.total);
      }

      console.log('[PROMO] Payment result', result);
      await completePayment(result);
    } catch (error) {
      console.log('[PROMO] Payment error:', error);
      if (error?.code !== 'E_USER_CANCELLED') {
        Alert.alert(t('screens.checkout.errorTitle'), getIapErrorMessage(error));
      }
    } finally {
      setRefreshing(false);
    }
  };

  const stepConfig = useMemo(
    () => [
      {
        headerTitle: 'screens.checkout.header',
        footerTitle: refreshing
          ? 'screens.checkout.processing'
          : Platform.OS === 'ios'
            ? 'screens.checkout.payWithApple'
            : 'screens.checkout.payWithStripe',
        content: (
          <CourseSummary
            course={courseInfo}
            promoInput={promoInput}
            onChangePromo={setPromoInput}
            onApplyPromo={handleApplyPromo}
            onClearPromo={() => {
              setPromoInput('');
              clearAppliedPromo();
            }}
            promoLoading={promoLoading}
            promoError={promoError}
            promoSuccess={promoSuccess}
            promoApplied={Boolean(appliedPromo)}
            footerTitle={
              refreshing
                ? 'screens.checkout.processing'
                : Platform.OS === 'ios'
                  ? 'screens.checkout.payWithApple'
                  : 'screens.checkout.payWithStripe'
            }
            onFooterPress={onCheckoutPress}
            footerDisabled={refreshing}
          />
        ),
      },
      {
        headerTitle: 'screens.checkout.recipient',
        footerTitle: 'screens.checkout.close',
        content: (
          <ReceiptDetails
            course={courseInfo}
            receipt={receiptData}
            footerTitle="screens.checkout.close"
            onFooterPress={onCheckoutPress}
            footerDisabled={refreshing}
          />
        ),
      },
    ],
    [
      courseInfo,
      receiptData,
      refreshing,
      promoInput,
      promoLoading,
      promoError,
      promoSuccess,
      appliedPromo,
    ],
  );

  const activeStep = stepConfig[currentStep];

  return (
    <ScreenWrapper
      scrollEnabled
      headerUnScrollable={() => <Header title={activeStep.headerTitle} />}
      paddingHorizontal={0}>
      <View style={styles.container}>{activeStep.content}</View>
    </ScreenWrapper>
  );
};

const PriceRow = ({label, value, large = false}) => (
  <View style={styles.priceRow}>
    <CustomText
      label={label}
      fontFamily={fonts.jakartaMedium}
      fontSize={large ? 20 : 16}
      color={large ? '#1B1B24' : '#4F4F4F'}
    />
    <CustomText
      label={value}
      fontFamily={fonts.jakartaMedium}
      fontSize={large ? 20 : 16}
      color={'#1B1B24'}
      removeTranslation
    />
  </View>
);

const CourseInfoHeader = ({course}) => {
  const {t} = useTranslation();
  return (
    <>
    <View style={styles.courseInfoRow}>
      <ImageFast
        source={
          course.cover ? {uri: String(course.cover)} : Images.trendingpicture
        }
        style={styles.courseSummaryImage}
        resizeMode="cover"
      />
      <View style={styles.courseInfoText}>
        {!!course.tag && (
          <CustomText
            label={course.tag}
            fontFamily={fonts.jakartaBold}
            fontSize={11}
            color={'#0298EF'}
            removeTranslation
          />
        )}
        <CustomText
          label={course.title}
          numberOfLines={3}
          fontFamily={fonts.jakartaMedium}
          fontSize={20}
          color={'#1B1B24'}
          removeTranslation
        />
        {!!course.subtitle && (
          <CustomText
            label={course.subtitle}
            numberOfLines={3}
            fontFamily={fonts.jakartaRegular}
            fontSize={13}
            color={'#464555'}
            marginTop={4}
            removeTranslation
          />
        )}
        {course.lessonCount > 0 && (
          <CustomText
            label={t('screens.checkout.lessonsCount', {
              count: String(course.lessonCount).padStart(2, '0'),
            })}
            fontFamily={fonts.jakartaSemiBold}
            fontSize={12}
            color={'#64748B'}
            marginTop={6}
            removeTranslation
          />
        )}
      </View>
    </View>
    <CustomHorizontalLine color={'#EBEBEB'} />
    </>
  );
};

const CourseSummary = ({
  course,
  promoInput,
  onChangePromo,
  onApplyPromo,
  onClearPromo,
  promoLoading,
  promoError,
  promoSuccess,
  promoApplied,
  footerTitle,
  onFooterPress,
  footerDisabled,
}) => {
  return (
    <View style={styles.courseSummaryContainer}>
      <CustomText
        label="screens.checkout.courseSummary"
        fontFamily={fonts.jakartaMedium}
        fontSize={20}
        color={'#1B1B24'}
      />
      <CourseInfoHeader course={course} />

      <CustomText
        label="screens.checkout.promoCode"
        fontFamily={fonts.jakartaMedium}
        fontSize={20}
        color={'#1B1B24'}
        marginTop={10}
      />
      <CustomText
        label="screens.checkout.promoSubtitle"
        fontFamily={fonts.jakartaRegular}
        fontSize={13}
        color={'#64748B'}
        marginTop={4}
      />
      <View style={styles.promoRow}>
        <TextInput
          value={promoInput}
          onChangeText={onChangePromo}
          placeholder=""
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
          autoCorrect={false}
          editable={!promoLoading}
          style={styles.promoInput}
        />
        <TouchableOpacity
          activeOpacity={0.85}
          disabled={promoLoading}
          onPress={promoApplied ? onClearPromo : onApplyPromo}
          style={[
            styles.promoBtn,
            promoApplied ? styles.promoBtnClear : styles.promoBtnApply,
            promoLoading && styles.promoBtnDisabled,
          ]}>
          {promoLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <CustomText
              label={
                promoApplied
                  ? 'screens.checkout.promoRemove'
                  : 'screens.checkout.promoApply'
              }
              fontFamily={fonts.jakartaSemiBold}
              fontSize={13}
              color="#FFFFFF"
            />
          )}
        </TouchableOpacity>
      </View>
      {!!promoError && (
        <CustomText
          label={promoError}
          fontFamily={fonts.jakartaRegular}
          fontSize={12}
          color="#DC2626"
          marginTop={6}
          removeTranslation
        />
      )}
      {!!promoSuccess && !promoError && (
        <CustomText
          label={promoSuccess}
          fontFamily={fonts.jakartaRegular}
          fontSize={12}
          color="#16A34A"
          marginTop={6}
          removeTranslation
        />
      )}
      {promoApplied && !!course.promoCode ? (
        <CustomText
          label={`Applied: ${course.promoCode}`}
          fontFamily={fonts.jakartaSemiBold}
          fontSize={12}
          color="#0298EF"
          marginTop={4}
          removeTranslation
        />
      ) : null}

      <CustomText
        label="screens.checkout.priceBreakdown"
        fontFamily={fonts.jakartaMedium}
        fontSize={20}
        color={'#1B1B24'}
        marginTop={16}
      />
      <PriceRow
        label="screens.checkout.coursePrice"
        value={course.formattedCoursePrice}
      />
      <PriceRow label="screens.checkout.discount" value={course.formattedDiscount} />
      <PriceRow label="screens.checkout.fee" value={course.formattedFee} />
      <CustomHorizontalLine color={'#EBEBEB'} />
      <PriceRow label="screens.checkout.total" value={course.formattedTotal} large />

      <View style={styles.endBuyWrap}>
        <CustomButton
          title={footerTitle}
          onPress={onFooterPress}
          disabled={footerDisabled}
          backgroundColor={'#0298EF'}
          fontSize={20}
        />
      </View>
    </View>
  );
};

// const CoursePaymentMethod = () => {
//   const [paymentMethod, setPaymentMethod] = useState();
//   const toggleStripeSelection = () => {
//     setPaymentMethod(prevMethod =>
//       prevMethod === 'stripe' ? undefined : 'stripe',
//     );
//   };
//   return (
//     <View style={styles.courseSummaryContainer}>
//       <CustomText
//         label="Payment Method"
//         fontFamily={fonts.jakartaMedium}
//         fontSize={20}
//         color={'#1B1B24'}
//       />
//       <View
//         style={{
//           flexDirection: 'row',
//           gap: 10,
//           marginTop: 10,
//           justifyContent: 'space-between',
//           borderWidth: 1,
//           borderColor: '#EBEBEB',
//           padding: 10,
//           borderRadius: 10,
//         }}>
//         <View style={{flexDirection: 'row', gap: 10}}>
//           <ImageFast
//             source={Images.stripe}
//             style={{
//               width: 30,
//               height: 12,
//               resizeMode: 'cover',
//               marginTop: 10,
//             }}
//           />
//           <CustomText
//             label="Stripe"
//             fontFamily={fonts.regular}
//             fontSize={16}
//             color={'#060606'}
//           />
//         </View>
//         <CustomCheckBox
//           value={paymentMethod === 'stripe'}
//           onValueChange={toggleStripeSelection}
//           style={{marginTop: 8}}
//         />
//       </View>
//     </View>
//   );
// };

const ReceiptDetails = ({
  course,
  receipt,
  footerTitle,
  onFooterPress,
  footerDisabled,
}) => {
  const receiptRows = receipt
    ? [
        receipt.purchaseId && {
          label: 'screens.checkout.purchaseId',
          value: String(receipt.purchaseId),
        },
        receipt.paymentId && {
          label: 'screens.checkout.paymentId',
          value: String(receipt.paymentId),
        },
        receipt.paymentMethod && {
          label: 'screens.checkout.paymentMethod',
          value: receipt.paymentMethod,
        },
        receipt.userName && {label: 'screens.checkout.name', value: receipt.userName},
        receipt.amount && {label: 'screens.checkout.amountPaid', value: receipt.amount},
        receipt.time && {label: 'screens.checkout.date', value: receipt.time},
        receipt.message && {label: 'screens.checkout.status', value: receipt.message},
      ].filter(Boolean)
    : [];

  return (
    <View style={styles.courseSummaryContainer}>
      <CustomText
        label="screens.checkout.recipient"
        fontFamily={fonts.jakartaMedium}
        fontSize={20}
        color={'#1B1B24'}
      />
      <View style={{marginTop: 15}}>
        <CourseInfoHeader course={course} />
      </View>

      {receiptRows.length > 0 && (
        <>
          <CustomText
            label="screens.checkout.paymentDetails"
            fontFamily={fonts.jakartaMedium}
            fontSize={20}
            color={'#1B1B24'}
            marginTop={10}
          />
          {receiptRows.map(row => (
            <PriceRow key={row.label} label={row.label} value={row.value} />
          ))}
          <CustomHorizontalLine color={'#EBEBEB'} />
        </>
      )}

      <CustomText
        label="screens.checkout.priceBreakdown"
        fontFamily={fonts.jakartaMedium}
        fontSize={20}
        color={'#1B1B24'}
        marginTop={10}
      />
      <PriceRow
        label="screens.checkout.coursePrice"
        value={course.formattedCoursePrice}
      />
      <PriceRow label="screens.checkout.discount" value={course.formattedDiscount} />
      <PriceRow label="screens.checkout.fee" value={course.formattedFee} />
      <CustomHorizontalLine color={'#EBEBEB'} />
      <PriceRow label="screens.checkout.total" value={course.formattedTotal} large />

      <View style={styles.endBuyWrap}>
        <CustomButton
          title={footerTitle}
          onPress={onFooterPress}
          disabled={footerDisabled}
          backgroundColor={'#0298EF'}
          fontSize={20}
        />
      </View>
    </View>
  );
};

export default CourseCheckout;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FCF8FF',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 28,
  },
  courseSummaryContainer: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  endBuyWrap: {
    marginTop: 20,
  },
  courseSummaryImage: {
    width: 117,
    height: 117,
    borderRadius: 10,
  },
  courseInfoRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
  },
  courseInfoText: {
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
    justifyContent: 'space-between',
  },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  promoInput: {
    flex: 1,
    minWidth: 0,
    height: 46,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    color: '#1B1B24',
    fontFamily: fonts.jakartaMedium,
    fontSize: 14,
  },
  promoBtn: {
    height: 46,
    minWidth: 88,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoBtnApply: {
    backgroundColor: '#0298EF',
  },
  promoBtnClear: {
    backgroundColor: '#64748B',
  },
  promoBtnDisabled: {
    opacity: 0.7,
  },
});
