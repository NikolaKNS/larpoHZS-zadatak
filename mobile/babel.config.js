// Expo SDK 58 wires Reanimated through babel-preset-expo.
// When react-native-worklets is installed, the preset appends
// react-native-worklets/plugin last. Adding that plugin here as well
// runs it twice and breaks the bundle.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { reanimated: true, worklets: true }]],
  };
};
