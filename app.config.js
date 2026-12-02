// EAS supplies the restricted Android key during the native build.
module.exports = ({ config }) => {
  const apiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  if (process.env.EAS_BUILD_PLATFORM === 'android' && !apiKey) {
    throw new Error('Set GOOGLE_MAPS_ANDROID_API_KEY in the EAS environment for this Android build.');
  }
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', { androidGoogleMapsApiKey: apiKey }],
    ],
  };
};
