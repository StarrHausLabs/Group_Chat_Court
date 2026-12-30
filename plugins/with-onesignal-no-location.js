const { withGradleProperties, withPodfile } = require('@expo/config-plugins');

const FLAG = "ENV['ONESIGNAL_DISABLE_LOCATION'] = 'true'";
const PROPERTY = 'onesignal.disableLocation';

/**
 * Leaves OneSignal's location code out of the app. We never ask where anyone is, and Apple flags
 * apps that carry location code without saying why (ITMS-90683).
 */
module.exports = function withOneSignalNoLocation(config) {
  const ios = withPodfile(config, (mod) => {
    if (!mod.modResults.contents.includes(FLAG)) mod.modResults.contents = `${FLAG}\n${mod.modResults.contents}`;
    return mod;
  });
  return withGradleProperties(ios, (mod) => {
    mod.modResults = mod.modResults.filter((p) => p.type !== 'property' || p.key !== PROPERTY);
    mod.modResults.push({ type: 'property', key: PROPERTY, value: 'true' });
    return mod;
  });
};
