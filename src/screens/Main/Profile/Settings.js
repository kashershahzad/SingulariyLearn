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

const SETTINGS_ITEMS = [
  {
    id: 'notification',
    title: 'screens.settings.notificationTitle',
    subtitle: 'screens.settings.notificationSubtitle',
  },
  {
    id: 'profileView',
    title: 'screens.settings.profileViewTitle',
    subtitle: 'screens.settings.profileViewSubtitle',
  },
];

const toBool = value =>
  value === true || value === 1 || value === '1';

const Settings = () => {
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
        alignItems: 'center',
        paddingVertical: 16,
      },
      rowText: {
        flex: 1,
        paddingRight: 12,
      },
      switchWrap: {
        paddingTop: 2,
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

  const [toggles, setToggles] = useState({
    notification: true,
    profileView: false,
  });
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
      console.log('[SETTINGS] get body', body);
      const response = await ApiRequest(body);
      console.log('[SETTINGS] get response', response);

      const data =
        response?.data?.settings ||
        response?.data?.data?.settings ||
        response?.data?.data ||
        response?.data ||
        {};
      setToggles({
        notification: toBool(data.notification ?? data.notifications),
        profileView: toBool(data.profile_view ?? data.profileView),
      });
    } catch (error) {
      console.log('[SETTINGS] get error', error);
      ToastMessage('Failed to load settings.', 'error', 'top');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleUpdate = async () => {
    if (!token) {
      ToastMessage('Please login to update settings.', 'error', 'top');
      return;
    }

    setSaving(true);
    try {
      const body = {
        type: 'update_settings',
        user_id: String(token),
        notification: toggles.notification ? 1 : 0,
        profile_view: toggles.profileView ? 1 : 0,
      };
      console.log('[SETTINGS] update body', body);
      const response = await ApiRequest(body);
      console.log('[SETTINGS] update response', response);

      if (response?.status === 200 && response?.data?.result !== false) {
        ToastMessage(
          response?.data?.message || 'Settings updated successfully.',
          'success',
          'top',
        );
      } else {
        ToastMessage(
          response?.data?.message || 'Failed to update settings.',
          'error',
          'top',
        );
      }
    } catch (error) {
      console.log('[SETTINGS] update error', error);
      ToastMessage('Failed to update settings.', 'error', 'top');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper
      paddingHorizontal={0}
      headerUnScrollable={() => <Header2 title="screens.settings.header" />}>
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <View style={styles.container}>
          <CustomText
            label="screens.settings.categories"
            fontSize={12}
            fontFamily={fonts.jakartaSemiBold}
            color={colors.textPrimary}
            marginBottom={12}
          />
          <View style={styles.card}>
            {SETTINGS_ITEMS.map((item, index) => (
              <View key={item.id}>
                <View style={styles.row}>
                  <View style={styles.rowText}>
                    <CustomText
                      label={item.title}
                      fontSize={16}
                      fontFamily={fonts.jakartaSemiBold}
                      color={colors.textPrimary}
                      lineHeight={18}
                    />
                    <CustomText
                      label={item.subtitle}
                      fontSize={12}
                      fontFamily={fonts.jakartaRegular}
                      color={colors.textSecondary}
                      lineHeight={16}
                      marginTop={6}
                    />
                  </View>
                  <View style={styles.switchWrap}>
                    <CustomToggle
                      value={toggles[item.id]}
                      onValueChange={value =>
                        setToggles(prev => ({...prev, [item.id]: value}))
                      }
                      trackColorOn={colors.switchTrackOn}
                      trackColorOff={colors.switchTrackOff}
                      thumbColor={colors.switchThumb}
                    />
                  </View>
                </View>
                {index < SETTINGS_ITEMS.length - 1 ? (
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
                  label="screens.settings.update"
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

export default Settings;
