module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      'babel-preset-expo',
      'nativewind/babel',   // v4.2 changed to preset format — must be in presets, not plugins
    ],
    plugins: [
      [
        'module-resolver',
        {
          alias: {
            '@clarity/ui': '../../packages/ui/src',
            '@clarity/api': '../../packages/api/src',
          },
        },
      ],
      // Required for react-native-reanimated v4 — must be last.
      // Note: in reanimated v4, the worklets plugin moved to react-native-worklets.
      'react-native-worklets/plugin',
    ],
  };
};
