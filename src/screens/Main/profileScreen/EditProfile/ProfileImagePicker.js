import React, {useState} from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Text,
  Platform,
  Alert,
  Linking,
  PermissionsAndroid,
} from 'react-native';
import ImageFast from '../../../../components/ImageFast';
import {Images} from '../../../../assets/images';
import {openCamera, openPicker} from 'react-native-image-crop-picker';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ApiRequestMultiMedia} from '../../../../services/ApiRequest';
import {useSelector} from 'react-redux';

const normalizeFileUri = uri => {
  if (!uri) {
    return uri;
  }
  if (Platform.OS === 'android' && !String(uri).startsWith('file://') && !String(uri).startsWith('content://')) {
    return `file://${uri}`;
  }
  return uri;
};

const ProfileImagePicker = ({imageUri, onImageSelected, uploadimage}) => {
  const token = useSelector(state => state.authConfig.token);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const insets = useSafeAreaInsets();

  const ensureAndroidPermissions = async type => {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      if (type === 'camera') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }

      // Gallery permissions differ by Android version
      const sdk = Number(Platform.Version);
      if (sdk >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }

      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (error) {
      console.log('[PROFILE_IMAGE] permission request error', error);
      return false;
    }
  };

  const uploadImageToServer = async image => {
    try {
      setIsUploading(true);
      const rawUri = typeof image === 'string' ? image : image.path;
      const uri = normalizeFileUri(rawUri);
      const mime =
        typeof image === 'string' ? 'image/jpeg' : image.mime || 'image/jpeg';
      const name =
        typeof image === 'string'
          ? 'profile_image.jpg'
          : image.filename ||
            (mime.includes('png') ? 'profile_image.png' : 'profile_image.jpg');

      const formData = new FormData();
      formData.append('file', {
        uri,
        type: mime,
        name,
      });
      formData.append('type', 'upload_data');
      formData.append('uploadtype', 'image');
      formData.append('user_id', String(token));

      console.log('[PROFILE_IMAGE] upload request', {
        uri,
        mime,
        name,
        user_id: token,
      });

      const response = await ApiRequestMultiMedia(formData);
      console.log('[PROFILE_IMAGE] upload response', response?.data);

      const uploadedUrl =
        response?.data?.url ||
        response?.data?.image ||
        response?.data?.data?.url ||
        '';

      if (!uploadedUrl) {
        throw new Error(
          response?.data?.message || 'Upload succeeded but no image URL returned',
        );
      }

      uploadimage(uploadedUrl);
      return response.data;
    } catch (error) {
      console.error('[PROFILE_IMAGE] upload error', {
        message: error?.message,
        response: error?.response?.data,
        status: error?.response?.status,
      });
      Alert.alert(
        'Error',
        error?.response?.data?.message ||
          error?.message ||
          'Failed to upload image',
      );
      // Do not rethrow — otherwise outer catch shows misleading "Failed to process image"
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const isCameraUnavailableError = err => {
    const msg = String(err?.message ?? '').toLowerCase();
    return (
      msg.includes('simulator') ||
      msg.includes('cannot run camera') ||
      (msg.includes('camera') && msg.includes('not available'))
    );
  };

  const isPermissionDeniedError = err => {
    const msg = String(err?.message ?? '').toLowerCase();
    const code = String(err?.code ?? '').toLowerCase();
    return (
      msg.includes('did not grant') ||
      msg.includes('permission') ||
      msg.includes('denied') ||
      code.includes('permission') ||
      code.includes('e_no_library') ||
      code.includes('e_no_camera')
    );
  };

  const handleImagePick = async type => {
    try {
      const allowed = await ensureAndroidPermissions(type);
      if (!allowed) {
        Alert.alert(
          type === 'camera' ? 'Camera access needed' : 'Photo access needed',
          type === 'camera'
            ? 'Please allow camera access in Settings to take a profile photo.'
            : 'Please allow photo access in Settings to choose a profile photo.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => setIsModalVisible(false),
            },
            {text: 'Open Settings', onPress: () => Linking.openSettings()},
          ],
        );
        return;
      }

      const pickerOptions = {
        mediaType: 'photo',
        cropping: true,
        cropperCircleOverlay: true,
        width: 600,
        height: 600,
        compressImageQuality: 0.8,
        forceJpg: true,
        includeBase64: false,
      };

      console.log('[PROFILE_IMAGE] opening picker', {type, platform: Platform.OS});

      const image =
        type === 'camera'
          ? await openCamera(pickerOptions)
          : await openPicker(pickerOptions);

      console.log('[PROFILE_IMAGE] picker result', {
        path: image?.path,
        mime: image?.mime,
        size: image?.size,
        width: image?.width,
        height: image?.height,
      });

      if (!image?.path) {
        Alert.alert('Error', 'No image selected');
        return;
      }

      onImageSelected(image.path);
      await uploadImageToServer(image);
      setIsModalVisible(false);
    } catch (error) {
      console.log('[PROFILE_IMAGE] picker error', {
        message: error?.message,
        code: error?.code,
        error,
      });

      if (
        error?.message === 'User cancelled image selection' ||
        String(error?.code || '').includes('E_PICKER_CANCELLED')
      ) {
        setIsModalVisible(false);
        return;
      }

      if (isCameraUnavailableError(error)) {
        Alert.alert(
          'Camera not available',
          "Camera isn't available on this device. Please use 'Choose from Gallery'.",
          [{text: 'OK'}],
        );
        return;
      }

      if (isPermissionDeniedError(error)) {
        Alert.alert(
          'Photo access needed',
          'To choose a profile photo, please allow access in Settings.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => setIsModalVisible(false),
            },
            {text: 'Open Settings', onPress: () => Linking.openSettings()},
          ],
        );
        return;
      }

      Alert.alert(
        'Error',
        error?.message
          ? `Failed to process image: ${error.message}`
          : 'Failed to process image',
      );
      setIsModalVisible(false);
    }
  };

  const showImagePickerOptions = () => {
    setIsModalVisible(true);
  };

  const closeModal = () => {
    setIsModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={showImagePickerOptions} disabled={isUploading}>
        <ImageFast
          source={
            imageUri && imageUri !== ''
              ? {uri: imageUri}
              : Images.placeholderUser
          }
          resizeMode={'contain'}
          style={[styles.profileImage, isUploading && styles.uploadingImage]}
        />
        <ImageFast
          source={Images.edit}
          resizeMode={'contain'}
          style={styles.editIcon}
        />
        {isUploading && (
          <View style={styles.uploadingOverlay}>
            <Text style={styles.uploadingText}>Uploading...</Text>
          </View>
        )}
      </TouchableOpacity>

      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeModal}>
          <View
            style={[
              styles.modalContainer,
              {paddingBottom: insets.bottom + 16},
            ]}>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => handleImagePick('camera')}
              disabled={isUploading}>
              <Text style={styles.optionText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => handleImagePick('gallery')}
              disabled={isUploading}>
              <Text style={styles.optionText}>Choose from Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={closeModal}
              disabled={isUploading}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 20,
    position: 'relative',
  },
  profileImage: {
    width: 107,
    height: 107,
    borderRadius: 53.5,
  },
  editIcon: {
    width: 23,
    height: 23,
    position: 'absolute',
    bottom: 0,
    right: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  optionButton: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  optionText: {
    fontSize: 16,
    textAlign: 'center',
  },
  cancelButton: {
    paddingVertical: 16,
    marginTop: 8,
  },
  cancelText: {
    fontSize: 16,
    textAlign: 'center',
    color: 'red',
    fontWeight: '600',
  },
  uploadingImage: {
    opacity: 0.7,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 53.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default ProfileImagePicker;
