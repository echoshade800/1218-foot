import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SegmentsDAO } from '../../src/db/dao';
import { getDayLabel, isToday, isYesterday } from '../../src/logic/formatters';
import SegmentCard from '../../src/components/SegmentCard';

export default function TimelineScreen() {
  const [segments, setSegments] = useState([]);
  const [viewMode, setViewMode] = useState('day');
  const [refreshing, setRefreshing] = useState(false);
  const [groupedSegments, setGroupedSegments] = useState({});

  useEffect(() => {
    loadSegments();
    const interval = setInterval(loadSegments, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    groupSegmentsByDate();
  }, [segments, viewMode]);

  async function loadSegments() {
    try {
      const allSegments = await SegmentsDAO.getRecent(100);
      setSegments(allSegments);
    } catch (error) {
      console.error('Failed to load segments:', error);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await loadSegments();
    setRefreshing(false);
  }

  function groupSegmentsByDate() {
    const grouped = {};

    segments.forEach(segment => {
      const date = new Date(segment.startTs);
      let key;

      if (viewMode === 'day') {
        if (isToday(segment.startTs)) {
          key = 'Today';
        } else if (isYesterday(segment.startTs)) {
          key = 'Yesterday';
        } else {
          key = getDayLabel(segment.startTs);
        }
      } else if (viewMode === 'month') {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      } else {
        key = String(date.getFullYear());
      }

      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(segment);
    });

    setGroupedSegments(grouped);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Your Footprint</Text>
          <Text style={styles.headerSubtitle}>2/5</Text>
        </View>
        <View style={styles.viewModeButtons}>
          <TouchableOpacity
            style={[styles.modeButton, viewMode === 'day' && styles.modeButtonActive]}
            onPress={() => setViewMode('day')}
          >
            <Text style={[styles.modeButtonText, viewMode === 'day' && styles.modeButtonTextActive]}>
              Day
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, viewMode === 'month' && styles.modeButtonActive]}
            onPress={() => setViewMode('month')}
          >
            <Text style={[styles.modeButtonText, viewMode === 'month' && styles.modeButtonTextActive]}>
              Month
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, viewMode === 'year' && styles.modeButtonActive]}
            onPress={() => setViewMode('year')}
          >
            <Text style={[styles.modeButtonText, viewMode === 'year' && styles.modeButtonTextActive]}>
              Year
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#888" />
        }
      >
        {Object.keys(groupedSegments).length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="footsteps-outline" size={64} color="#444" />
            <Text style={styles.emptyText}>No footprints yet</Text>
            <Text style={styles.emptySubtext}>Start tracking to record your journey</Text>
          </View>
        ) : (
          Object.entries(groupedSegments).map(([date, dateSegments]) => (
            <View key={date} style={styles.dateGroup}>
              <Text style={styles.dateHeader}>{date}</Text>
              {dateSegments.map((segment, index) => (
                <SegmentCard
                  key={segment.id}
                  segment={segment}
                  previousSegment={dateSegments[index + 1]}
                  isLast={index === dateSegments.length - 1}
                />
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000'
  },
  header: {
    padding: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222'
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666'
  },
  viewModeButtons: {
    flexDirection: 'row',
    marginTop: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 4
  },
  modeButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6
  },
  modeButtonActive: {
    backgroundColor: '#333'
  },
  modeButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600'
  },
  modeButtonTextActive: {
    color: '#fff'
  },
  scrollView: {
    flex: 1
  },
  dateGroup: {
    marginBottom: 24
  },
  dateHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#111'
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginTop: 16
  },
  emptySubtext: {
    fontSize: 14,
    color: '#444',
    marginTop: 8
  }
});
