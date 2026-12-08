import {Dimensions} from 'react-native';
import Snackbar from 'react-native-snackbar';

export const ToastMessage = (message, type = 'text', position = 'bottom') => {
  if (typeof message === 'string') {
    let backgroundColor;
    switch (type) {
      case 'error':
        backgroundColor = '#FF0000'; // Red for error
        break;
      case 'success':
        backgroundColor = '#4bb543'; // Green for success
        break;
      default:
        backgroundColor = '#323232'; // Default background color
    }

    const screenHeight = Dimensions.get('window').height;
    // Snackbar only supports bottom anchor; large marginBottom pushes it near the top.
    const marginBottom =
      position === 'top' ? Math.max(screenHeight - 140, 80) : 0;

    Snackbar.show({
      text: message,
      duration: Snackbar.LENGTH_SHORT,
      backgroundColor,
      marginBottom,
    });
  } else {
    return;
  }
};
