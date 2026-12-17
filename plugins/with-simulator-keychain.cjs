const { writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { withDangerousMod, withXcodeProject, IOSConfig } = require('expo/config-plugins');

const entitlements = 'UnrushSimulator.entitlements';

module.exports = function withSimulatorKeychain(config) {
  const identifier = `UNRUSHDEV0.${config.ios.bundleIdentifier}`;
  const project = withXcodeProject(config, (mod) => {
    const xcode = mod.modResults;
    const target = xcode.getFirstTarget().firstTarget;
    const configs = IOSConfig.XcodeUtils.getBuildConfigurationsForListId(
      xcode,
      target.buildConfigurationList,
    );
    for (const [, entry] of configs) {
      entry.buildSettings['"CODE_SIGN_ENTITLEMENTS[sdk=iphonesimulator*]"'] = entitlements;
    }
    return mod;
  });
  return withDangerousMod(project, [
    'ios',
    async (mod) => {
      await writeFile(
        join(mod.modRequest.platformProjectRoot, entitlements),
        `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>application-identifier</key>
  <string>${identifier}</string>
  <key>keychain-access-groups</key>
  <array><string>${identifier}</string></array>
</dict>
</plist>
`,
      );
      return mod;
    },
  ]);
};
