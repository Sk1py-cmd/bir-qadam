// Expo SDK 54 on Windows can resolve a relative Android entry against the
// npm monorepo's Metro server root instead of this Expo application's root.
// Keep these roots aligned until the upstream Expo CLI path fix is in use.
// Expo's default config still supplies monorepo watchFolders/module resolution.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.server.unstable_serverRoot = __dirname;

module.exports = config;
