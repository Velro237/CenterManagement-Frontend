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

// English and German are loaded on demand in the app (dynamic import); Jest has no dynamic import, so preload them here.
{
  const i18n = require('./src/i18n').default;
  i18n.addResourceBundle('en', 'translation', require('./src/i18n/locales/en.json'));
  i18n.addResourceBundle('de', 'translation', require('./src/i18n/locales/de.json'));
  // texts of the sign-up without a centre (also loaded on demand in the app)
  for (const l of ['fr', 'en', 'de']) i18n.addResourceBundle(l, 'translation', { solo: require(`./src/i18n/locales/solo/${l}.json`) }, true, false);
  // (on a copy: the French file is the very object the store holds, and tests compare the files)
  i18n.store.data.fr.translation = JSON.parse(JSON.stringify(i18n.store.data.fr.translation));
  for (const l of ['fr', 'en', 'de']) i18n.addResourceBundle(l, 'translation', require(`./src/i18n/locales/platform/${l}.json`), true, false);
  for (const l of ['fr', 'en', 'de']) i18n.addResourceBundle(l, 'translation', require(`./src/i18n/locales/office/${l}.json`), true, false);
}

// device language under Jest: French (the app default), so tests do not depend on the machine's locale
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'fr', languageTag: 'fr-FR' }],
  getCalendars: () => [{ timeZone: 'Africa/Douala' }],
}));
