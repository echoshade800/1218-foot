import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import useAppStore from '../../src/store/useAppStore';
import { MetaDAO } from '../../src/db/dao';
import { resetDatabase } from '../../src/db/schema';
import { checkPermissions } from '../../src/tracking/locationTracker';
import { exportData, importData } from '../../src/utils/exportImport';

export default function SettingsScreen() {
  const { powerMode, setPowerMode, permissions, setPermissions } = useAppStore();
  const [isLowPower, setIsLowPower] = useState(false);

  useEffect(() => {
    loadSettings();
    checkAndUpdatePermissions();
  }, []);

  async function loadSettings() {
    try {
      const mode = await MetaDAO.get('powerMode');
      const isLow = mode === 'lowPower';
      setIsLowPower(isLow);
      setPowerMode(mode || 'standard');
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  async function checkAndUpdatePermissions() {
    const perms = await checkPermissions();
    setPermissions(perms);
  }

  async function handlePowerModeToggle(value) {
    const mode = value ? 'lowPower' : 'standard';
    setIsLowPower(value);
    setPowerMode(mode);
    await MetaDAO.set('powerMode', mode);
  }

  async function handleExport(rangeInDays) {
    try {
      const result = await exportData(rangeInDays);
      if (result.success) {
        Alert.alert('Export Successful', `Data exported to ${result.fileName}`);
      } else {
        Alert.alert('Export Failed', result.error);
      }
    } catch (error) {
      Alert.alert('Export Error', error.message);
    }
  }

  async function handleImport() {
    try {
      const result = await importData();
      if (result.success) {
        Alert.alert('Import Successful', result.message);
      } else {
        Alert.alert('Import Failed', result.message);
      }
    } catch (error) {
      Alert.alert('Import Error', error.message);
    }
  }

  function handleClearData() {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all tracking data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetDatabase();
              Alert.alert('Success', 'All data has been cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear data: ' + error.message);
            }
          }
        }
      ]
    );
  }

  function renderPermissionStatus() {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Permissions</Text>

        <View style={styles.permissionItem}>
          <View style={styles.permissionLeft}>
            <Ionicons
              name={permissions.foreground ? 'checkmark-circle' : 'close-circle'}
              size={24}
              color={permissions.foreground ? '#52C41A' : '#E74C3C'}
            />
            <Text style={styles.permissionText}>Foreground Location</Text>
          </View>
          <Text style={styles.permissionStatus}>
            {permissions.foreground ? 'Granted' : 'Denied'}
          </Text>
        </View>

        <View style={styles.permissionItem}>
          <View style={styles.permissionLeft}>
            <Ionicons
              name={permissions.background ? 'checkmark-circle' : 'close-circle'}
              size={24}
              color={permissions.background ? '#52C41A' : '#E74C3C'}
            />
            <Text style={styles.permissionText}>Background Location</Text>
          </View>
          <Text style={styles.permissionStatus}>
            {permissions.background ? 'Granted' : 'Denied'}
          </Text>
        </View>

        {Platform.OS !== 'web' && (
          <Text style={styles.permissionNote}>
            Background location is required for automatic tracking. You can grant permissions in system settings.
          </Text>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView style={styles.scrollView}>
        {renderPermissionStatus()}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tracking Settings</Text>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="battery-half" size={24} color="#FFA940" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingText}>Low Power Mode</Text>
                <Text style={styles.settingSubtext}>
                  Reduces tracking frequency to save battery
                </Text>
              </View>
            </View>
            <Switch
              value={isLowPower}
              onValueChange={handlePowerModeToggle}
              trackColor={{ false: '#333', true: '#4A90E2' }}
              thumbColor={isLowPower ? '#fff' : '#888'}
            />
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color="#666" />
            <Text style={styles.infoText}>
              Standard mode: GPS every 5 seconds, better accuracy{'\n'}
              Low power mode: GPS every 15 seconds, extended battery life
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleExport(null)}
          >
            <Ionicons name="download" size={24} color="#4A90E2" />
            <Text style={styles.actionButtonText}>Export All Data</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleExport(30)}
          >
            <Ionicons name="download-outline" size={24} color="#4A90E2" />
            <Text style={styles.actionButtonText}>Export Last 30 Days</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleImport}
          >
            <Ionicons name="cloud-upload" size={24} color="#52C41A" />
            <Text style={styles.actionButtonText}>Import Data</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.dangerButton]}
            onPress={handleClearData}
          >
            <Ionicons name="trash" size={24} color="#E74C3C" />
            <Text style={[styles.actionButtonText, styles.dangerText]}>
              Clear All Data
            </Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>

          <View style={styles.aboutItem}>
            <Text style={styles.aboutLabel}>App Version</Text>
            <Text style={styles.aboutValue}>1.0.0</Text>
          </View>

          <View style={styles.aboutItem}>
            <Text style={styles.aboutLabel}>Platform</Text>
            <Text style={styles.aboutValue}>{Platform.OS}</Text>
          </View>

          {Platform.OS !== 'web' && (
            <View style={styles.warningBox}>
              <Ionicons name="warning" size={20} color="#FFA940" />
              <Text style={styles.warningText}>
                Background tracking consumes battery. iOS and Android have system limitations on background execution. For best results, keep app in foreground when possible.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Footprint Tracker</Text>
          <Text style={styles.footerSubtext}>
            All data is stored locally on your device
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
  section: {
    marginTop: 24,
    marginHorizontal: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8
  },
  permissionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  permissionText: {
    fontSize: 16,
    color: '#fff',
    marginLeft: 12
  },
  permissionStatus: {
    fontSize: 14,
    color: '#888'
  },
  permissionNote: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    lineHeight: 18
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  settingTextContainer: {
    marginLeft: 12,
    flex: 1
  },
  settingText: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 4
  },
  settingSubtext: {
    fontSize: 12,
    color: '#666'
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4A90E2'
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 12,
    color: '#888',
    lineHeight: 18
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8
  },
  actionButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
    marginLeft: 12
  },
  dangerButton: {
    borderWidth: 1,
    borderColor: '#E74C3C33'
  },
  dangerText: {
    color: '#E74C3C'
  },
  aboutItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8
  },
  aboutLabel: {
    fontSize: 16,
    color: '#888'
  },
  aboutValue: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600'
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#FFA940'
  },
  warningText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 12,
    color: '#888',
    lineHeight: 18
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32
  },
  footerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666'
  },
  footerSubtext: {
    fontSize: 12,
    color: '#444',
    marginTop: 4
  }
});
