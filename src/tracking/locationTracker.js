import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { PointsDAO } from '../db/dao';
import { cleanSignal } from '../logic/signalCleaner';

const BACKGROUND_LOCATION_TASK = 'background-location-task';

let foregroundSubscription = null;
let isTracking = false;
let onLocationUpdate = null;

export function setLocationCallback(callback) {
  onLocationUpdate = callback;
}

TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error('Background location task error:', error);
    return;
  }
  if (data) {
    const { locations } = data;

    for (const location of locations) {
      const point = {
        ts: location.timestamp,
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy,
        speed: location.coords.speed,
        heading: location.coords.heading,
        provider: 'gps',
        isBackground: true
      };

      const cleaned = cleanSignal(point);

      try {
        await PointsDAO.insert(cleaned);
        console.log('Background location saved:', cleaned.lat, cleaned.lng);
      } catch (error) {
        console.error('Failed to save background location:', error);
      }
    }
  }
});

export async function requestPermissions() {
  try {
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();

    if (foregroundStatus !== 'granted') {
      return { granted: false, message: 'Foreground location permission denied' };
    }

    const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();

    if (backgroundStatus !== 'granted') {
      return {
        granted: true,
        backgroundGranted: false,
        message: 'Foreground granted, but background location permission denied. Background tracking will not work.'
      };
    }

    return { granted: true, backgroundGranted: true };
  } catch (error) {
    console.error('Permission request error:', error);
    return { granted: false, message: error.message };
  }
}

export async function checkPermissions() {
  try {
    const foreground = await Location.getForegroundPermissionsAsync();
    const background = await Location.getBackgroundPermissionsAsync();

    return {
      foreground: foreground.status === 'granted',
      background: background.status === 'granted'
    };
  } catch (error) {
    console.error('Check permissions error:', error);
    return { foreground: false, background: false };
  }
}

export async function startForegroundTracking() {
  if (Platform.OS === 'web') {
    console.log('Foreground tracking not fully supported on web');
    return;
  }

  try {
    if (foregroundSubscription) {
      foregroundSubscription.remove();
    }

    foregroundSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 0
      },
      async (location) => {
        const point = {
          ts: location.timestamp,
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          accuracy: location.coords.accuracy,
          speed: location.coords.speed,
          heading: location.coords.heading,
          provider: 'gps',
          isBackground: false
        };

        const cleaned = cleanSignal(point);

        try {
          await PointsDAO.insert(cleaned);
          if (onLocationUpdate) {
            onLocationUpdate(cleaned);
          }
        } catch (error) {
          console.error('Failed to save foreground location:', error);
        }
      }
    );

    console.log('Foreground tracking started');
  } catch (error) {
    console.error('Failed to start foreground tracking:', error);
    throw error;
  }
}

export function stopForegroundTracking() {
  if (foregroundSubscription) {
    foregroundSubscription.remove();
    foregroundSubscription = null;
    console.log('Foreground tracking stopped');
  }
}

export async function startBackgroundTracking(powerMode = 'standard') {
  if (Platform.OS === 'web') {
    console.log('Background tracking not supported on web');
    return;
  }

  try {
    const isTaskDefined = TaskManager.isTaskDefined(BACKGROUND_LOCATION_TASK);
    if (!isTaskDefined) {
      console.error('Background location task not defined');
      return;
    }

    const hasStarted = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
    if (hasStarted) {
      console.log('Background location already running');
      return;
    }

    const options = powerMode === 'lowPower'
      ? {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 15000,
          distanceInterval: 50,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: 'Footprint',
            notificationBody: 'Recording your location in background',
            notificationColor: '#333333'
          }
        }
      : {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: 'Footprint',
            notificationBody: 'Recording your location in background',
            notificationColor: '#333333'
          }
        };

    await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, options);
    console.log('Background tracking started with mode:', powerMode);
  } catch (error) {
    console.error('Failed to start background tracking:', error);
    throw error;
  }
}

export async function stopBackgroundTracking() {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    const hasStarted = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
    if (hasStarted) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
      console.log('Background tracking stopped');
    }
  } catch (error) {
    console.error('Failed to stop background tracking:', error);
  }
}

export async function startTracking(powerMode = 'standard') {
  if (isTracking) {
    console.log('Already tracking');
    return;
  }

  await startForegroundTracking();
  await startBackgroundTracking(powerMode);
  isTracking = true;
}

export async function stopTracking() {
  stopForegroundTracking();
  await stopBackgroundTracking();
  isTracking = false;
}

export function getTrackingStatus() {
  return isTracking;
}

export async function getCurrentLocation() {
  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High
    });

    return {
      ts: location.timestamp,
      lat: location.coords.latitude,
      lng: location.coords.longitude,
      accuracy: location.coords.accuracy,
      speed: location.coords.speed,
      heading: location.coords.heading
    };
  } catch (error) {
    console.error('Failed to get current location:', error);
    return null;
  }
}
