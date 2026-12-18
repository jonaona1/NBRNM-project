import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { FONTS } from '../ui/text';
import { DataProvider } from '../lib/data';
import { LangProvider } from '../lib/i18n';
import { SelectionProvider } from '../lib/selection';

export default function Root() {
  const [ready, failed] = useFonts(FONTS);
  if (!ready && !failed) return null;
  return <LangProvider><DataProvider><SelectionProvider><StatusBar style="light" /><Stack screenOptions={{ headerShown: false }} /></SelectionProvider></DataProvider></LangProvider>;
}
