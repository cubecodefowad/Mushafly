const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Translation datasets ship as ZIP archives read by expo-asset, not as JSON.
if (!config.resolver.assetExts.includes("zip")) {
  config.resolver.assetExts.push("zip");
}

module.exports = config;
