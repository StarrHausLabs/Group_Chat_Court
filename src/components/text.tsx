import { Text as RNText, type TextProps } from 'react-native';

const WEIGHT_FAMILY: Record<string, string> = {
  'font-normal': 'font-sans',
  'font-medium': 'font-sans-medium',
  'font-semibold': 'font-sans-semibold',
  'font-bold': 'font-sans-bold',
  'font-extrabold': 'font-sans-extrabold',
  'font-black': 'font-sans-extrabold',
};

const FAMILY = /(^|\s)(font-display|font-sans[\w-]*|font-mono|font-serif)(\s|$)/;

// Every label is Plus Jakarta Sans unless it asks for the display face. A weight class
// becomes the matching font file (no synthetic bold on Android).
function withFont(className: string | undefined) {
  const parts = (className ?? '').split(/\s+/).filter(Boolean);
  const hasFamily = FAMILY.test(parts.join(' '));
  const mapped = parts
    .map((p) => {
      const family = WEIGHT_FAMILY[p];
      if (!family) return p;
      return hasFamily ? '' : family;
    })
    .filter(Boolean);
  const familyAdded = mapped.some((p) => p.startsWith('font-sans') || p === 'font-display');
  if (!familyAdded && !hasFamily) mapped.unshift('font-sans');
  return mapped.join(' ');
}

export function Text({ className, ...props }: TextProps & { className?: string }) {
  return <RNText className={withFont(className)} {...props} />;
}
