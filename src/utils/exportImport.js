import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { PointsDAO, SegmentsDAO, AccelDAO, MetaDAO } from '../db/dao';
import { getDatabase } from '../db/schema';

export async function exportData(rangeInDays = null) {
  try {
    let points, segments, accel;

    if (rangeInDays) {
      const cutoffTime = Date.now() - (rangeInDays * 24 * 60 * 60 * 1000);
      points = await PointsDAO.getByTimeRange(cutoffTime, Date.now());
      segments = await SegmentsDAO.getByTimeRange(cutoffTime, Date.now());
      accel = await AccelDAO.getByTimeRange(cutoffTime, Date.now());
    } else {
      points = await PointsDAO.getAll();
      segments = await SegmentsDAO.getAll();
      const db = getDatabase();
      accel = await db.getAllAsync('SELECT * FROM accel ORDER BY ts DESC');
    }

    const schemaVersion = await MetaDAO.get('schemaVersion');
    const powerMode = await MetaDAO.get('powerMode');

    const exportData = {
      version: '1.0',
      schemaVersion: schemaVersion || '1',
      exportedAt: Date.now(),
      rangeInDays: rangeInDays || 'all',
      data: {
        points: points,
        segments: segments,
        accel: accel
      },
      settings: {
        powerMode: powerMode || 'standard'
      }
    };

    const jsonString = JSON.stringify(exportData, null, 2);

    const fileName = `footprint_export_${new Date().toISOString().split('T')[0]}.json`;
    const fileUri = `${FileSystem.documentDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, jsonString);

    await MetaDAO.set('lastExportTs', Date.now());

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Export Footprint Data',
        UTI: 'public.json'
      });
    }

    return { success: true, fileName, fileUri };
  } catch (error) {
    console.error('Export failed:', error);
    return { success: false, error: error.message };
  }
}

export async function importData() {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true
    });

    if (result.canceled) {
      return { success: false, message: 'Import cancelled' };
    }

    const fileContent = await FileSystem.readAsStringAsync(result.assets[0].uri);
    const importedData = JSON.parse(fileContent);

    if (!importedData.schemaVersion) {
      return { success: false, message: 'Invalid data format: missing schemaVersion' };
    }

    const currentSchemaVersion = await MetaDAO.get('schemaVersion');
    if (importedData.schemaVersion !== currentSchemaVersion) {
      console.warn('Schema version mismatch. Attempting to import anyway...');
    }

    const db = getDatabase();

    await db.withTransactionAsync(async () => {
      if (importedData.data.points && importedData.data.points.length > 0) {
        for (const point of importedData.data.points) {
          await PointsDAO.insert(point);
        }
      }

      if (importedData.data.segments && importedData.data.segments.length > 0) {
        for (const segment of importedData.data.segments) {
          await SegmentsDAO.insert(segment);
        }
      }

      if (importedData.data.accel && importedData.data.accel.length > 0) {
        for (const sample of importedData.data.accel) {
          await AccelDAO.insert(sample);
        }
      }

      if (importedData.settings && importedData.settings.powerMode) {
        await MetaDAO.set('powerMode', importedData.settings.powerMode);
      }
    });

    return {
      success: true,
      message: `Imported ${importedData.data.points?.length || 0} points, ${importedData.data.segments?.length || 0} segments`
    };
  } catch (error) {
    console.error('Import failed:', error);
    return { success: false, message: error.message };
  }
}
