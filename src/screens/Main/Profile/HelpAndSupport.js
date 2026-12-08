import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {useCallback, useRef, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import LinearGradient from 'react-native-linear-gradient';
import ScreenWrapper from '../../../components/ScreenWrapper';
import Header2 from '../DmvLicenses/Molecules/Header2';
import CustomText from '../../../components/CustomText';
import CustomInput from '../../../components/CustomInput';
import fonts from '../../../assets/fonts';
import {COLORS} from '../../../utils/COLORS';
import {ApiRequest} from '../../../services/ApiRequest';
import {ToastMessage} from '../../../utils/ToastMessage';

const formatChatTime = value => {
  if (!value) {
    return '';
  }
  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const sortThreads = rows =>
  [...(Array.isArray(rows) ? rows : [])].sort((a, b) => {
    const dateA = new Date(
      String(a?.timestamp || a?.created_at || '').replace(' ', 'T'),
    ).getTime();
    const dateB = new Date(
      String(b?.timestamp || b?.created_at || '').replace(' ', 'T'),
    ).getTime();
    if (Number.isNaN(dateA) || Number.isNaN(dateB)) {
      return Number(a?.id || 0) - Number(b?.id || 0);
    }
    return dateA - dateB;
  });

const HelpAndSupport = () => {
  const {t} = useTranslation();
  const listRef = useRef(null);
  const token = useSelector(state => state.authConfig.token);
  const userData = useSelector(state => state.users.userData);

  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState(userData?.name || '');
  const [email, setEmail] = useState(userData?.email || '');
  const [message, setMessage] = useState('');

  const fetchMessages = useCallback(
    async ({silent = false} = {}) => {
      if (!token) {
        setThreads([]);
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
      }

      try {
        const response = await ApiRequest({
          type: 'get_support_messages',
          user_id: String(token),
        });

        if (response?.data?.result === false) {
          setThreads([]);
          if (!silent) {
            ToastMessage(
              response?.data?.message || t('screens.helpSupport.loadFailed'),
              'error',
            );
          }
          return;
        }

        setThreads(sortThreads(response?.data?.data));
      } catch (error) {
        console.log('get_support_messages error', error);
        if (!silent) {
          ToastMessage(t('screens.helpSupport.loadFailed'), 'error');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [t, token],
  );

  useFocusEffect(
    useCallback(() => {
      setName(userData?.name || '');
      setEmail(userData?.email || '');
      fetchMessages();
    }, [fetchMessages, userData?.email, userData?.name]),
  );

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd?.({animated: true});
    });
  }, []);

  const openModal = () => {
    setName(userData?.name || name);
    setEmail(userData?.email || email);
    setMessage('');
    setModalVisible(true);
  };

  const closeModal = () => {
    if (sending) {
      return;
    }
    setModalVisible(false);
  };

  const handleSend = async () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      ToastMessage(t('screens.helpSupport.missingFieldsBody'), 'error', 'top');
      return;
    }

    if (!token) {
      ToastMessage(t('screens.helpSupport.loginRequired'), 'error', 'top');
      return;
    }

    setSending(true);
    try {
      const response = await ApiRequest({
        type: 'add_data',
        table_name: 'contact_us',
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        user_id: String(token),
      });

      if (
        response?.data?.result === false ||
        response?.data?.result === 'false'
      ) {
        ToastMessage(
          response?.data?.message || t('screens.helpSupport.sendFailed'),
          'error',
          'top',
        );
        return;
      }

      const trimmed = message.trim();
      setMessage('');
      setModalVisible(false);
      ToastMessage(
        response?.data?.message || t('screens.helpSupport.thankYou'),
        'success',
        'top',
      );

      setThreads(prev =>
        sortThreads([
          ...prev,
          {
            id: `local-${Date.now()}`,
            original_message: trimmed,
            message: trimmed,
            timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
            has_reply: 0,
            admin_reply: '',
            reply: '',
          },
        ]),
      );
      scrollToEnd();
      fetchMessages({silent: true});
    } catch (error) {
      console.error('Contact us error:', error);
      ToastMessage(t('screens.helpSupport.genericError'), 'error', 'top');
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({item}) => {
    const userText = String(
      item?.original_message || item?.message || '',
    ).trim();
    const adminText = String(item?.admin_reply || item?.reply || '').trim();
    const userTime = item?.timestamp || item?.created_at || '';
    const adminTime = item?.replied_at || '';

    if (!userText && !adminText) {
      return null;
    }

    return (
      <View style={styles.threadCard}>
        <View style={styles.userRow}>
          <View style={styles.userBubble}>
            <Text style={styles.youLabel}>{t('screens.helpSupport.you')}</Text>
            <Text style={styles.userText}>{userText}</Text>
            {!!userTime && (
              <Text style={styles.userTime}>{formatChatTime(userTime)}</Text>
            )}
          </View>
        </View>

        {!!adminText && (
          <View style={styles.adminRow}>
            <View style={styles.adminBubble}>
              <Text style={styles.supportLabel}>
                {t('screens.helpSupport.supportTeam')}
              </Text>

              <View style={styles.quoteBox}>
                <Text style={styles.quoteTitle}>
                  {t('screens.helpSupport.replyingTo')}
                </Text>
                <Text style={styles.quoteText} numberOfLines={3}>
                  {userText}
                </Text>
              </View>

              <Text style={styles.adminText}>{adminText}</Text>
              {!!adminTime && (
                <Text style={styles.adminTime}>{formatChatTime(adminTime)}</Text>
              )}
            </View>
          </View>
        )}

        {!adminText && (
          <Text style={styles.pendingText}>
            {t('screens.helpSupport.waitingReply')}
          </Text>
        )}
      </View>
    );
  };

  return (
    <ScreenWrapper
      paddingHorizontal={0}
      backgroundColor="#F5F8FC"
      headerUnScrollable={() => <Header2 title="screens.helpSupport.header" />}>
      <View style={styles.flex}>
        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color="#0298EF" />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={threads}
            keyExtractor={(item, index) => String(item?.id || index)}
            renderItem={renderItem}
            contentContainerStyle={[
              styles.listContent,
              threads.length === 0 && styles.listEmptyContent,
            ]}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={scrollToEnd}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchMessages({silent: true});
            }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <CustomText
                  label="screens.helpSupport.emptyTitle"
                  fontSize={16}
                  fontFamily={fonts.jakartaSemiBold}
                  color="#1B1B24"
                  textAlign="center"
                />
                <CustomText
                  label="screens.helpSupport.emptySubtitle"
                  fontSize={13}
                  fontFamily={fonts.jakartaRegular}
                  color="#8E94A3"
                  textAlign="center"
                  marginTop={6}
                />
              </View>
            }
          />
        )}

        <View style={styles.footer}>
          <TouchableOpacity activeOpacity={0.85} onPress={openModal}>
            <LinearGradient
              colors={['#0298EF', '#015789']}
              start={{x: 0.5, y: 0}}
              end={{x: 0.5, y: 1}}
              style={styles.newMessageBtn}>
              <CustomText
                label="screens.helpSupport.newMessage"
                fontSize={16}
                fontFamily={fonts.jakartaSemiBold}
                color="#FFFFFF"
                lineHeight={22}
              />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={closeModal}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <CustomText
                label="screens.helpSupport.newMessage"
                fontSize={18}
                fontFamily={fonts.jakartaBold}
                color="#1B1B24"
                lineHeight={24}
              />
              <TouchableOpacity onPress={closeModal} hitSlop={10}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <CustomText
                label="screens.helpSupport.name"
                fontSize={14}
                fontFamily={fonts.jakartaMedium}
                color="#464555"
                marginBottom={6}
                lineHeight={18}
              />
              <CustomInput
                placeholder={t('screens.helpSupport.name')}
                value={name}
                onChangeText={setName}
                placeholderTextColor={COLORS.graytext}
                bgcolor="#FFFFFF"
                borderColor="#EBEBEB"
                borderRadius={10}
                height={52}
                marginBottom={14}
              />

              <CustomText
                label="screens.helpSupport.email"
                fontSize={14}
                fontFamily={fonts.jakartaMedium}
                color="#464555"
                marginBottom={6}
                lineHeight={18}
              />
              <CustomInput
                placeholder={t('screens.helpSupport.email')}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor={COLORS.graytext}
                bgcolor="#FFFFFF"
                borderColor="#EBEBEB"
                borderRadius={10}
                height={52}
                marginBottom={14}
              />

              <CustomText
                label="screens.helpSupport.message"
                fontSize={14}
                fontFamily={fonts.jakartaMedium}
                color="#464555"
                marginBottom={6}
                lineHeight={18}
              />
              <CustomInput
                placeholder={t('screens.helpSupport.message')}
                value={message}
                onChangeText={setMessage}
                multiline
                height={120}
                textAlignVertical="top"
                placeholderTextColor={COLORS.graytext}
                bgcolor="#FFFFFF"
                borderColor="#EBEBEB"
                borderRadius={10}
                marginBottom={18}
              />

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSend}
                disabled={sending}>
                <LinearGradient
                  colors={['#0298EF', '#015789']}
                  start={{x: 0.5, y: 0}}
                  end={{x: 0.5, y: 1}}
                  style={[styles.sendButton, sending && styles.sendDisabled]}>
                  {sending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <CustomText
                      label="screens.helpSupport.send"
                      fontSize={18}
                      fontFamily={fonts.jakartaSemiBold}
                      color="#FFFFFF"
                      lineHeight={24}
                    />
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  );
};

export default HelpAndSupport;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  listEmptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  threadCard: {
    marginBottom: 14,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  userBubble: {
    maxWidth: '86%',
    backgroundColor: '#0298EF',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  youLabel: {
    fontFamily: fonts.jakartaSemiBold,
    fontSize: 11,
    lineHeight: 14,
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 4,
  },
  userText: {
    fontFamily: fonts.jakartaRegular,
    fontSize: 14,
    lineHeight: 20,
    color: '#FFFFFF',
  },
  userTime: {
    marginTop: 6,
    fontFamily: fonts.jakartaRegular,
    fontSize: 10,
    lineHeight: 12,
    color: 'rgba(255,255,255,0.8)',
    alignSelf: 'flex-end',
  },
  adminRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: 8,
  },
  adminBubble: {
    maxWidth: '90%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6ECF2',
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  supportLabel: {
    fontFamily: fonts.jakartaSemiBold,
    fontSize: 11,
    lineHeight: 14,
    color: '#0298EF',
    marginBottom: 8,
  },
  quoteBox: {
    backgroundColor: '#F3F7FB',
    borderLeftWidth: 3,
    borderLeftColor: '#0298EF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  quoteTitle: {
    fontFamily: fonts.jakartaSemiBold,
    fontSize: 10,
    lineHeight: 13,
    color: '#5B6472',
    marginBottom: 3,
  },
  quoteText: {
    fontFamily: fonts.jakartaRegular,
    fontSize: 12,
    lineHeight: 16,
    color: '#464555',
  },
  adminText: {
    fontFamily: fonts.jakartaRegular,
    fontSize: 14,
    lineHeight: 20,
    color: '#1B1B24',
  },
  adminTime: {
    marginTop: 6,
    fontFamily: fonts.jakartaRegular,
    fontSize: 10,
    lineHeight: 12,
    color: '#8E94A3',
    alignSelf: 'flex-end',
  },
  pendingText: {
    marginTop: 6,
    marginLeft: 4,
    fontFamily: fonts.jakartaMedium,
    fontSize: 11,
    lineHeight: 14,
    color: '#8E94A3',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: '#E6ECF2',
    backgroundColor: '#FFFFFF',
  },
  newMessageBtn: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 28 : 18,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  closeText: {
    fontSize: 18,
    color: '#6B7280',
    paddingHorizontal: 4,
  },
  sendButton: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  sendDisabled: {
    opacity: 0.7,
  },
});
