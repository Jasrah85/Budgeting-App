const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [monorepoRoot];

config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

config.resolver.disableHierarchicalLookup = true;

// react-native-reanimated v4 and react-native-worklets point their
// "react-native" package.json field at "src/index" (raw TypeScript source).
// Letting Metro resolve from source balloons the module count from ~600 to
// 2000+ and causes an OOM crash on the worker.  Redirect these two packages
// to their pre-compiled "lib/module" output which is the same API surface
// but requires no TypeScript transforms and is far smaller.
const COMPILED_PACKAGES = new Set([
  'react-native-reanimated',
  'react-native-worklets',
]);

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const bare = moduleName.split('/')[0];
  if (COMPILED_PACKAGES.has(bare) && moduleName === bare) {
    const pkg = require(`${bare}/package.json`);
    const compiled = pkg.module ?? pkg.main;
    return {
      filePath: require.resolve(path.join(bare, compiled)),
      type: 'sourceFile',
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: './global.css' });
