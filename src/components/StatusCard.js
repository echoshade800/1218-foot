import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatDuration } from '../logic/formatters';

export default function StatusCard({ currentSegment, previousSegment }) {
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    if (!currentSegment) {
      setElapsedTime(0);
      return;
    }

    const updateTime = () => {
      const elapsed = Date.now() - currentSegment.startTs;
      setElapsedTime(Math.floor(elapsed / 60000));
    };

    updateTime();
    const interval = setInterval(updateTime, 10000);

    return () => clearInterval(interval);
  }, [currentSegment]);

  if (!currentSegment) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#2a2a2a', '#1a1a1a']}
          style={styles.card}
        >
          <Text style={styles.title}>Waiting for Location</Text>
          <Text style={styles.subtitle}>Start tracking to see your status</Text>
          <Text style={styles.duration}>--</Text>
        </LinearGradient>
      </View>
    );
  }

  if (currentSegment.type === 'stay') {
    const action = getStayAction(currentSegment);
    const place = currentSegment.placeLabel || 'Nearby';

    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#2a2a2a', '#1a1a1a']}
          style={styles.card}
        >
          <Text style={styles.title}>{action}</Text>
          <Text style={styles.subtitle}>{place}</Text>
          <Text style={styles.duration}>{formatDuration(elapsedTime)}</Text>
        </LinearGradient>
      </View>
    );
  } else {
    const fromPlace = previousSegment && previousSegment.type === 'stay'
      ? previousSegment.placeLabel || 'Previous Location'
      : 'Previous Location';

    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#2a2a2a', '#1a1a1a']}
          style={styles.card}
        >
          <Text style={styles.title}>Moving</Text>
          <Text style={styles.subtitle}>Left: {fromPlace}</Text>
          <Text style={styles.duration}>{formatDuration(elapsedTime)}</Text>
        </LinearGradient>
      </View>
    );
  }
}

function getStayAction(segment) {
  const durationMin = Math.floor((Date.now() - segment.startTs) / 60000);

  if (durationMin > 180) {
    return 'Working Seriously';
  }

  return 'Staying';
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 8
  },
  card: {
    borderRadius: 16,
    padding: 20,
    minHeight: 100,
    justifyContent: 'space-between'
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 6
  },
  subtitle: {
    fontSize: 16,
    color: '#aaaaaa',
    marginBottom: 12
  },
  duration: {
    fontSize: 18,
    fontWeight: '600',
    color: '#888888'
  }
});
