import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import useAppStore from '../../src/store/useAppStore';
import StatusCard from '../../src/components/StatusCard';
import {
  startTracking,
  stopTracking,
  requestPermissions,
  setLocationCallback,
  getCurrentLocation
} from '../../src/tracking/locationTracker';
import { startAccelerometerTracking, stopAccelerometerTracking } from '../../src/tracking/accelerometerTracker';
import { addPointToBuffer, getCurrentSegment } from '../../src/logic/segmenter';
import { PointsDAO, SegmentsDAO } from '../../src/db/dao';

export default function MapScreen() {
  const { isTracking, setTracking, currentLocation, setCurrentLocation, setCurrentSegment, powerMode } = useAppStore();
  const [recentPoints, setRecentPoints] = useState([]);
  const [currentSegmentData, setCurrentSegmentData] = useState(null);
  const [previousSegment, setPreviousSegment] = useState(null);
  const mapRef = useRef(null);

  useEffect(() => {
    initMap();
    return () => {
      if (isTracking) {
        handleStopTracking();
      }
    };
  }, []);

  useEffect(() => {
    setLocationCallback((location) => {
      setCurrentLocation(location);
      addPointToBuffer(location);

      const segment = getCurrentSegment();
      setCurrentSegmentData(segment);
      setCurrentSegment(segment);
    });

    const interval = setInterval(async () => {
      const recent = await PointsDAO.getRecent(100);
      setRecentPoints(recent.reverse());

      const segment = getCurrentSegment();
      setCurrentSegmentData(segment);
      setCurrentSegment(segment);

      const lastSegment = await SegmentsDAO.getLast();
      if (lastSegment) {
        setPreviousSegment(lastSegment);
      }
    }, 5000);

    return () => {
      clearInterval(interval);
      setLocationCallback(null);
    };
  }, []);

  async function initMap() {
    const location = await getCurrentLocation();
    if (location) {
      setCurrentLocation(location);
    }

    const recent = await PointsDAO.getRecent(100);
    setRecentPoints(recent.reverse());

    const lastSegment = await SegmentsDAO.getLast();
    if (lastSegment) {
      setPreviousSegment(lastSegment);
    }
  }

  async function handleStartTracking() {
    const perms = await requestPermissions();

    if (!perms.granted) {
      Alert.alert('Permission Required', perms.message || 'Location permission is required for tracking');
      return;
    }

    if (!perms.backgroundGranted) {
      Alert.alert(
        'Limited Permission',
        'Background location not granted. Tracking will only work when app is active.',
        [{ text: 'OK' }]
      );
    }

    try {
      await startTracking(powerMode);
      startAccelerometerTracking();
      setTracking(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to start tracking: ' + error.message);
    }
  }

  async function handleStopTracking() {
    await stopTracking();
    stopAccelerometerTracking();
    setTracking(false);
  }

  function handleCenterMap() {
    if (currentLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01
      });
    }
  }

  const initialRegion = currentLocation
    ? {
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01
      }
    : {
        latitude: 39.9042,
        longitude: 116.4074,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1
      };

  const polylineCoords = recentPoints.map(p => ({
    latitude: p.lat,
    longitude: p.lng
  }));

  if (Platform.OS === 'web') {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusCard currentSegment={currentSegmentData} previousSegment={previousSegment} />
        <View style={styles.webPlaceholder}>
          <Ionicons name="map-outline" size={64} color="#666" />
          <Text style={styles.webText}>Map view is not available on web</Text>
          <Text style={styles.webSubtext}>Please use iOS or Android app for full functionality</Text>
        </View>
        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.button, isTracking && styles.buttonActive]}
            onPress={isTracking ? handleStopTracking : handleStartTracking}
          >
            <Ionicons name={isTracking ? 'stop' : 'play'} size={24} color="#fff" />
            <Text style={styles.buttonText}>
              {isTracking ? 'Stop' : 'Start'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusCard currentSegment={currentSegmentData} previousSegment={previousSegment} />

      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        provider={PROVIDER_GOOGLE}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {polylineCoords.length > 1 && (
          <Polyline
            coordinates={polylineCoords}
            strokeColor="#4A90E2"
            strokeWidth={3}
          />
        )}

        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.lat,
              longitude: currentLocation.lng
            }}
            title="Current Location"
          />
        )}
      </MapView>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, isTracking && styles.buttonActive]}
          onPress={isTracking ? handleStopTracking : handleStartTracking}
        >
          <Ionicons name={isTracking ? 'stop' : 'play'} size={24} color="#fff" />
          <Text style={styles.buttonText}>
            {isTracking ? 'Stop' : 'Start'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.centerButton} onPress={handleCenterMap}>
          <Ionicons name="locate" size={24} color="#333" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000'
  },
  map: {
    flex: 1
  },
  webPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a'
  },
  webText: {
    marginTop: 16,
    fontSize: 18,
    color: '#fff',
    fontWeight: '600'
  },
  webSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#888'
  },
  controls: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginRight: 12
  },
  buttonActive: {
    backgroundColor: '#E74C3C'
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8
  },
  centerButton: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5
  }
});
