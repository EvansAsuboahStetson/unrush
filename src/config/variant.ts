const variants = {
  development: { name: 'Unrush Dev', suffix: '.dev', icon: 'dev', scheme: 'unrush-dev' },
  staging: { name: 'Unrush Staging', suffix: '.staging', icon: 'stage', scheme: 'unrush-staging' },
  production: { name: 'Unrush', suffix: '', icon: 'app', scheme: 'unrush' },
} as const;

export function getVariantConfig(variant: string | undefined) {
  if (variant !== 'development' && variant !== 'staging' && variant !== 'production') {
    throw new Error('Set APP_VARIANT to development, staging, or production.');
  }
  const { name, suffix, icon, scheme } = variants[variant];
  return {
    name,
    scheme,
    bundleIdentifier: `com.unrush.app${suffix}`,
    icon: `./assets/icon-${icon}.png`,
    updatesEnabled: false,
  };
}
