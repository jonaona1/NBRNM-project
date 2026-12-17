import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { FONTS } from '../ui/text';
import { DataProvider } from '../lib/data';
import { LangProvider } from '../lib/i18n';

export default function Root() {
  const [ready, failed] = useFonts(FONTS);
  if (!ready && !failed) return null;
  return <LangProvider><DataProvider><StatusBar style="light" /><Stack screenOptions={{ headerShown: false }} /></DataProvider></LangProvider>;
}
