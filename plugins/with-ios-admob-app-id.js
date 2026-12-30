const { withXcodeProject } = require('@expo/config-plugins');

const SETTING = 'ADMOB_IOS_APP_ID';

/**
 * Info.plist holds $(ADMOB_IOS_APP_ID). Xcode fills it with Google's test app ID in Debug builds
 * (the preview) and the owner's app ID in Release builds (TestFlight and the App Store).
 */
module.exports = function withIosAdmobAppId(config, { debug, release }) {
  if (!debug || !release) throw new Error('with-ios-admob-app-id needs both a debug and a release app ID.');
  return withXcodeProject(config, (mod) => {
    const configurations = Object.values(mod.modResults.pbxXCBuildConfigurationSection());
    for (const item of configurations) {
      if (!item || typeof item !== 'object' || !item.buildSettings) continue;
      item.buildSettings[SETTING] = `"${item.name === 'Debug' ? debug : release}"`;
    }
    return mod;
  });
};
