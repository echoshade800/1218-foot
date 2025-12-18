import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SegmentsDAO, PointsDAO } from '../../src/db/dao';
import { formatDuration, formatDistance } from '../../src/logic/formatters';

export default function StatsScreen() {
  const [todayStats, setTodayStats] = useState(null);
  const [weekStats, setWeekStats] = useState(null);
  const [monthStats, setMonthStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const now = Date.now();
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - 7);
      startOfWeek.setHours(0, 0, 0, 0);

      const startOfMonth = new Date();
      startOfMonth.setDate(startOfMonth.getDate() - 30);
      startOfMonth.setHours(0, 0, 0, 0);

      const todaySegments = await SegmentsDAO.getByTimeRange(startOfDay.getTime(), now);
      const weekSegments = await SegmentsDAO.getByTimeRange(startOfWeek.getTime(), now);
      const monthSegments = await SegmentsDAO.getByTimeRange(startOfMonth.getTime(), now);

      setTodayStats(calculateStats(todaySegments));
      setWeekStats(calculateStats(weekSegments));
      setMonthStats(calculateStats(monthSegments));
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  function calculateStats(segments) {
    let totalStayMin = 0;
    let totalMoveMin = 0;
    let totalDistance = 0;
    let stayCount = 0;
    let moveCount = 0;

    segments.forEach(seg => {
      if (seg.type === 'stay') {
        totalStayMin += seg.durationMin;
        stayCount++;
      } else {
        totalMoveMin += seg.durationMin;
        totalDistance += seg.distanceM || 0;
        moveCount++;
      }
    });

    return {
      totalStayMin,
      totalMoveMin,
      totalDistance,
      stayCount,
      moveCount,
      totalSegments: segments.length
    };
  }

  async function handleRefresh() {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  }

  function renderStatCard(title, stats) {
    if (!stats) {
      return (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      );
    }

    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{title}</Text>

        <View style={styles.statRow}>
          <View style={styles.statItem}>
            <Ionicons name="location" size={24} color="#4A90E2" />
            <Text style={styles.statValue}>{stats.stayCount}</Text>
            <Text style={styles.statLabel}>Stays</Text>
          </View>

          <View style={styles.statItem}>
            <Ionicons name="walk" size={24} color="#52C41A" />
            <Text style={styles.statValue}>{stats.moveCount}</Text>
            <Text style={styles.statLabel}>Moves</Text>
          </View>

          <View style={styles.statItem}>
            <Ionicons name="time" size={24} color="#FFA940" />
            <Text style={styles.statValue}>{formatDuration(stats.totalStayMin + stats.totalMoveMin)}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Stay Time</Text>
            <Text style={styles.detailValue}>{formatDuration(stats.totalStayMin)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Move Time</Text>
            <Text style={styles.detailValue}>{formatDuration(stats.totalMoveMin)}</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Distance</Text>
            <Text style={styles.detailValue}>{formatDistance(stats.totalDistance)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Segments</Text>
            <Text style={styles.detailValue}>{stats.totalSegments}</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Statistics</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#888" />
        }
      >
        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={20} color="#666" />
          <Text style={styles.infoText}>
            Track your movement patterns and understand your daily routine
          </Text>
        </View>

        {renderStatCard('Today', todayStats)}
        {renderStatCard('Last 7 Days', weekStats)}
        {renderStatCard('Last 30 Days', monthStats)}

        <View style={styles.noteBox}>
          <Text style={styles.noteTitle}>Power Consumption Note</Text>
          <Text style={styles.noteText}>
            Background location tracking can consume significant battery. Use low-power mode to extend battery life when precise tracking is not critical.
          </Text>
        </View>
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
    borderBottomWidth: 1,
    borderBottomColor: '#222'
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff'
  },
  scrollView: {
    flex: 1
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    margin: 16,
    padding: 12,
    borderRadius: 8
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#888',
    lineHeight: 20
  },
  card: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    paddingVertical: 20
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20
  },
  statItem: {
    alignItems: 'center'
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#333'
  },
  detailItem: {
    flex: 1
  },
  detailLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff'
  },
  noteBox: {
    backgroundColor: '#1a1a1a',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FFA940'
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFA940',
    marginBottom: 8
  },
  noteText: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20
  }
});
