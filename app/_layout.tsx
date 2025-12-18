import { useEffect, useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { initDatabase } from '../src/db/schema';
import { StorageUtils } from '../src/utils/StorageUtils';
import useAppStore from '../src/store/useAppStore';

export default function RootLayout() {
  useFrameworkReady();
  const router = useRouter();
  const { setUserData, setStorageData } = useAppStore();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  async function initializeApp() {
    try {
      await initDatabase();

      const userData = await StorageUtils.getUserData();
      const storageData = await StorageUtils.getData();

      setUserData(userData);
      setStorageData(storageData);

      if (!userData.onboardingComplete) {
        router.replace('/onboarding');
      }

      setIsReady(true);
    } catch (error) {
      console.error('Failed to initialize app:', error);
      setIsReady(true);
    }
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
