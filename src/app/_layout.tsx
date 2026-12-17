import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DataProvider } from '../lib/data';
import { LangProvider } from '../lib/i18n';

export default function Root() {
  return <LangProvider><DataProvider><StatusBar style="light" /><Stack screenOptions={{ headerShown: false }} /></DataProvider></LangProvider>;
}
