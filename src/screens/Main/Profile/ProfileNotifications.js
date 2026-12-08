import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {useCallback, useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import LinearGradient from 'react-native-linear-gradient';

import ScreenWrapper from '../../../components/ScreenWrapper';
import Header2 from '../DmvLicenses/Molecules/Header2';
import CustomText from '../../../components/CustomText';
import CustomToggle from '../../../components/CustomToggle';
import fonts from '../../../assets/fonts';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';
import {ApiRequest} from '../../../services/ApiRequest';
import {ToastMessage} from '../../../utils/ToastMessage';

const NOTIFICATION_ITEMS = [
  {
    id: 'allow',
    title: 'screens.profileNotifications.allow',
    subtitle: null,
  },
  {
    id: 'discount',
    title: 'screens.profileNotifications.discountTitle',
    subtitle: 'screens.profileNotifications.discountSubtitle',
  },
  {
    id: 'system',
    title: 'screens.profileNotifications.systemTitle',
    subtitle: 'screens.profileNotifications.systemSubtitle',
  },
  {
    id: 'location',
    title: 'screens.profileNotifications.locationTitle',
    subtitle: 'screens.profileNotifications.locationSubtitle',
  },
  {
    id: 'payment',
    title: 'screens.profileNotifications.paymentTitle',
    subtitle: 'screens.profileNotifications.paymentSubtitle',
  },
];

const DEFAULT_TOGGLES = {
  allow: true,
  discount: true,
  system: true,
  location: true,
  payment: true,
};

const toBool = value =>
  value === true || value === 1 || value === '1';

const ProfileNotifications = () => {
  const token = useSelector(state => state.authConfig.token);
  const {colors} = useTheme();
  const styles = useThemedStyles(c =>
    StyleSheet.create({
      container: {
        padding: 20,
        paddingBottom: 24,
        backgroundColor: c.screenBg,
        flex: 1,
      },
      card: {
        backgroundColor: c.card,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: c.border,
        paddingHorizontal: 16,
      },
      row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 16,
      },
      rowText: {
        flex: 1,
        paddingRight: 12,
      },
      switchWrap: {
        paddingTop: 2,
      },
      switchDisabled: {
        opacity: 0.45,
      },
      divider: {
        height: 1,
        backgroundColor: c.divider,
      },
      updateBtn: {
        marginTop: 24,
        height: 48,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
      },
      updateDisabled: {
        opacity: 0.7,
      },
      loaderWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
      },
    }),
  );

  const [toggles, setToggles] = useState(DEFAULT_TOGGLES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const body = {
        type: 'settings',
        user_id: String(token),
      };
      console.log('[NOTIFICATIONS] get body', body);
      const response = await ApiRequest(body);
      console.log('[NOTIFICATIONS] get response', response);

      const data =
        response?.data?.settings ||
        response?.data?.data?.settings ||
        response?.data?.data ||
        response?.data ||
        {};
      const allow = toBool(data.notification ?? data.allow_notifications);
      const next = {
        allow,
        discount: toBool(data.discount_notifications),
        system: toBool(data.system_notifications),
        location: toBool(data.location_notifications),
        payment: toBool(data.payment_notifications),
      };

      if (!allow) {
        next.discount = false;
        next.system = false;
        next.location = false;
        next.payment = false;
      }

      setToggles(next);
    } catch (error) {
      console.log('[NOTIFICATIONS] get error', error);
      ToastMessage('Failed to load notification settings.', 'error', 'top');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleToggle = (id, value) => {
    if (id !== 'allow' && !toggles.allow && value) {
      return;
    }

    setToggles(prev => {
      if (id === 'allow' && !value) {
        return {
          allow: false,
          discount: false,
          system: false,
          location: false,
          payment: false,
        };
      }

      return {...prev, [id]: value};
    });
  };

  const handleUpdate = async () => {
    if (!token) {
      ToastMessage('Please login to update notification settings.', 'error', 'top');
      return;
    }

    setSaving(true);
    try {
      const body = {
        type: 'update_settings',
        user_id: String(token),
        discount_notifications: toggles.allow && toggles.discount ? 1 : 0,
        system_notifications: toggles.allow && toggles.system ? 1 : 0,
        location_notifications: toggles.allow && toggles.location ? 1 : 0,
        payment_notifications: toggles.allow && toggles.payment ? 1 : 0,
      };
      console.log('[NOTIFICATIONS] update body', body);
      const response = await ApiRequest(body);
      console.log('[NOTIFICATIONS] update response', response);

      if (response?.status === 200 && response?.data?.result !== false) {
        ToastMessage(
          response?.data?.message || 'Notification settings updated.',
          'success',
          'top',
        );
      } else {
        ToastMessage(
          response?.data?.message || 'Failed to update notification settings.',
          'error',
          'top',
        );
      }
    } catch (error) {
      console.log('[NOTIFICATIONS] update error', error);
      ToastMessage('Failed to update notification settings.', 'error', 'top');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper
      paddingHorizontal={0}
      headerUnScrollable={() => (
        <Header2 title="screens.profileNotifications.header" />
      )}>
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <View style={styles.container}>
          <View style={styles.card}>
            {NOTIFICATION_ITEMS.map((item, index) => (
              <View key={item.id}>
                <View style={styles.row}>
                  <View style={styles.rowText}>
                    <CustomText
                      label={item.title}
                      fontSize={16}
                      fontFamily={fonts.jakartaSemiBold}
                      color={colors.textPrimary}
                      lineHeight={20}
                    />
                    {item.subtitle ? (
                      <CustomText
                        label={item.subtitle}
                        fontSize={12}
                        fontFamily={fonts.jakartaRegular}
                        color={colors.textSecondary}
                        lineHeight={16}
                        marginTop={6}
                      />
                    ) : null}
                  </View>
                  <View
                    style={[
                      styles.switchWrap,
                      item.id !== 'allow' &&
                        !toggles.allow &&
                        styles.switchDisabled,
                    ]}>
                    <CustomToggle
                      value={toggles[item.id]}
                      onValueChange={value => handleToggle(item.id, value)}
                      disabled={item.id !== 'allow' && !toggles.allow}
                      trackColorOn={colors.switchTrackOn}
                      trackColorOff={colors.switchTrackOff}
                      thumbColor={colors.switchThumb}
                    />
                  </View>
                </View>
                {index < NOTIFICATION_ITEMS.length - 1 ? (
                  <View style={styles.divider} />
                ) : null}
              </View>
            ))}
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleUpdate}
            disabled={saving}>
            <LinearGradient
              colors={['#0298EF', '#015789']}
              start={{x: 0.5, y: 0}}
              end={{x: 0.5, y: 1}}
              style={[styles.updateBtn, saving && styles.updateDisabled]}>
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <CustomText
                  label="screens.profileNotifications.update"
                  fontSize={16}
                  fontFamily={fonts.jakartaSemiBold}
                  color="#FFFFFF"
                  lineHeight={22}
                />
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </ScreenWrapper>
  );
};

export default ProfileNotifications;
