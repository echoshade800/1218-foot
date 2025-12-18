import { Accelerometer } from 'expo-sensors';
import { Platform, AppState } from 'react-native';
import { AccelDAO } from '../db/dao';

let subscription = null;
let isTracking = false;
let appStateSubscription = null;
let isInBackground = false;

export function startAccelerometerTracking() {
  if (Platform.OS === 'web') {
    console.log('Accelerometer tracking limited on web');
  }

  if (subscription) {
    subscription.remove();
  }

  Accelerometer.setUpdateInterval(1000);

  subscription = Accelerometer.addListener(async (data) => {
    const sample = {
      ts: Date.now(),
      x: data.x,
      y: data.y,
      z: data.z,
      isBackground: isInBackground
    };

    try {
      await AccelDAO.insert(sample);
    } catch (error) {
      console.error('Failed to save accelerometer data:', error);
    }
  });

  appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
    if (nextAppState === 'background' || nextAppState === 'inactive') {
      isInBackground = true;
      console.log('App went to background - accelerometer collection may be limited by system');
    } else if (nextAppState === 'active') {
      isInBackground = false;
      console.log('App returned to foreground');
    }
  });

  isTracking = true;
  console.log('Accelerometer tracking started');
}

export function stopAccelerometerTracking() {
  if (subscription) {
    subscription.remove();
    subscription = null;
  }

  if (appStateSubscription) {
    appStateSubscription.remove();
    appStateSubscription = null;
  }

  isTracking = false;
  console.log('Accelerometer tracking stopped');
}

export function getAccelerometerStatus() {
  return isTracking;
}

export async function checkAccelerometerAvailable() {
  try {
    const available = await Accelerometer.isAvailableAsync();
    return available;
  } catch (error) {
    console.error('Failed to check accelerometer availability:', error);
    return false;
  }
}
