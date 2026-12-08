import {StyleSheet, View} from 'react-native';
import React, {useRef, useState} from 'react';
import Video from 'react-native-video';

/**
 * Lesson / media video with full native controllers
 * (play/pause, seek, mute, fullscreen on supported platforms).
 */
const VideoPlayer = ({
  source,
  style,
  videoStyle,
  repeat = false,
  resizeMode = 'contain',
  paused: pausedProp,
}) => {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(pausedProp ?? false);

  return (
    <View style={[styles.videoWrapper, style]}>
      <Video
        ref={videoRef}
        source={source}
        style={[styles.video, videoStyle]}
        resizeMode={resizeMode}
        repeat={repeat}
        paused={pausedProp ?? paused}
        controls
        controlsStyles={{
          hideSeekBar: false,
          hideDuration: false,
          hidePosition: false,
          hidePlayPause: false,
          hideForward: false,
          hideRewind: false,
          hideNext: false,
          hidePrevious: false,
          hideFullscreen: false,
          hideNavigationBarOnFullScreenMode: true,
          hideNotificationBarOnFullScreenMode: true,
        }}
        ignoreSilentSwitch="ignore"
        playInBackground={false}
        playWhenInactive={false}
        onEnd={() => {
          if (!repeat) {
            setPaused(true);
            videoRef.current?.seek?.(0);
          }
        }}
        onError={error => {
          console.log('[VideoPlayer] error', error);
        }}
      />
    </View>
  );
};

export default VideoPlayer;

const styles = StyleSheet.create({
  videoWrapper: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
