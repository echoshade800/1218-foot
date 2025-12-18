import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatTime, formatDuration, getActivityDescription } from '../logic/formatters';

export default function SegmentCard({ segment, previousSegment, isLast }) {
  const description = getActivityDescription(segment, previousSegment);

  if (segment.type === 'move') {
    return (
      <View style={styles.container}>
        <View style={styles.timeline}>
          <Text style={styles.time}>{formatTime(segment.startTs)}</Text>
          <View style={styles.dotMove} />
          {!isLast && <View style={styles.line} />}
        </View>
        <View style={styles.content}>
          <View style={styles.moveBar}>
            <Text style={styles.moveText}>Moving ({description.duration})</Text>
            <View style={styles.moveDot} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.timeline}>
        <Text style={styles.time}>{formatTime(segment.startTs)}</Text>
        <View style={styles.dot} />
        {!isLast && <View style={styles.line} />}
      </View>
      <View style={styles.content}>
        <LinearGradient
          colors={['#2a2a2a', '#1a1a1a']}
          style={styles.card}
        >
          <Text style={styles.title}>{description.title}</Text>
          <Text style={styles.place}>{description.place}</Text>
          <Text style={styles.duration}>{description.duration}</Text>
        </LinearGradient>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: 0
  },
  timeline: {
    width: 80,
    alignItems: 'center',
    paddingTop: 4
  },
  time: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
    fontWeight: '500'
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4A90E2',
    marginBottom: 8
  },
  dotMove: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#52C41A',
    marginBottom: 8
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: '#333',
    minHeight: 40
  },
  content: {
    flex: 1,
    paddingRight: 16,
    paddingBottom: 16
  },
  card: {
    borderRadius: 16,
    padding: 16,
    minHeight: 100
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 6
  },
  place: {
    fontSize: 15,
    color: '#aaa',
    marginBottom: 12
  },
  duration: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600'
  },
  moveBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#52C41A'
  },
  moveText: {
    flex: 1,
    fontSize: 14,
    color: '#888',
    fontWeight: '500'
  },
  moveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#52C41A'
  }
});
