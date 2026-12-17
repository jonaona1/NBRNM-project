import { StyleSheet, Text as RNText, TextProps } from 'react-native';

export const FONTS = {
  'Montserrat-Regular': require('../../assets/fonts/Montserrat-Regular.ttf'), 'Montserrat-Medium': require('../../assets/fonts/Montserrat-Medium.ttf'),
  'Montserrat-SemiBold': require('../../assets/fonts/Montserrat-SemiBold.ttf'), 'Montserrat-Bold': require('../../assets/fonts/Montserrat-Bold.ttf'),
};
export const fontFor = (weight?: unknown) => { const w = Number(weight ?? 400); return w >= 700 ? 'Montserrat-Bold' : w >= 600 ? 'Montserrat-SemiBold' : w >= 500 ? 'Montserrat-Medium' : 'Montserrat-Regular'; };

/** Same as React Native's Text, in Montserrat. Phones need one font file per weight, so fontWeight picks the file. */
export function Text({ style, ...rest }: TextProps) {
  const { fontWeight, ...s } = StyleSheet.flatten(style) ?? {};
  return <RNText {...rest} style={[s, { fontFamily: fontFor(fontWeight) }]} />;
}
