jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// native speech recognition is not available under Jest (P2-13); tests that need it override this mock
jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    isRecognitionAvailable: () => false,
    requestPermissionsAsync: async () => ({ granted: false }),
    addListener: () => ({ remove: () => undefined }),
    start: () => undefined,
    stop: () => undefined,
  },
}));
