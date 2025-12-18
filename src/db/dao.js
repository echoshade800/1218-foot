import { getDatabase } from './schema';

export const PointsDAO = {
  async insert(point) {
    const db = getDatabase();
    const result = await db.runAsync(
      `INSERT INTO points (ts, lat, lng, accuracy, speed, heading, provider, isBackground)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        point.ts,
        point.lat,
        point.lng,
        point.accuracy || null,
        point.speed || null,
        point.heading || null,
        point.provider || 'gps',
        point.isBackground ? 1 : 0
      ]
    );
    return result.lastInsertRowId;
  },

  async insertBatch(points) {
    const db = getDatabase();
    await db.withTransactionAsync(async () => {
      for (const point of points) {
        await db.runAsync(
          `INSERT INTO points (ts, lat, lng, accuracy, speed, heading, provider, isBackground)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            point.ts,
            point.lat,
            point.lng,
            point.accuracy || null,
            point.speed || null,
            point.heading || null,
            point.provider || 'gps',
            point.isBackground ? 1 : 0
          ]
        );
      }
    });
  },

  async getRecent(limit = 100) {
    const db = getDatabase();
    const result = await db.getAllAsync(
      'SELECT * FROM points ORDER BY ts DESC LIMIT ?',
      [limit]
    );
    return result;
  },

  async getByTimeRange(startTs, endTs) {
    const db = getDatabase();
    const result = await db.getAllAsync(
      'SELECT * FROM points WHERE ts >= ? AND ts <= ? ORDER BY ts ASC',
      [startTs, endTs]
    );
    return result;
  },

  async getAll() {
    const db = getDatabase();
    const result = await db.getAllAsync('SELECT * FROM points ORDER BY ts DESC');
    return result;
  },

  async deleteOlderThan(ts) {
    const db = getDatabase();
    await db.runAsync('DELETE FROM points WHERE ts < ?', [ts]);
  }
};

export const AccelDAO = {
  async insert(sample) {
    const db = getDatabase();
    const result = await db.runAsync(
      'INSERT INTO accel (ts, x, y, z, isBackground) VALUES (?, ?, ?, ?, ?)',
      [sample.ts, sample.x, sample.y, sample.z, sample.isBackground ? 1 : 0]
    );
    return result.lastInsertRowId;
  },

  async getByTimeRange(startTs, endTs) {
    const db = getDatabase();
    const result = await db.getAllAsync(
      'SELECT * FROM accel WHERE ts >= ? AND ts <= ? ORDER BY ts ASC',
      [startTs, endTs]
    );
    return result;
  },

  async deleteOlderThan(ts) {
    const db = getDatabase();
    await db.runAsync('DELETE FROM accel WHERE ts < ?', [ts]);
  }
};

export const SegmentsDAO = {
  async insert(segment) {
    const db = getDatabase();
    const result = await db.runAsync(
      `INSERT INTO segments (startTs, endTs, type, durationMin, centerLat, centerLng, distanceM, placeType, placeLabel, confidence)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        segment.startTs,
        segment.endTs,
        segment.type,
        segment.durationMin,
        segment.centerLat || null,
        segment.centerLng || null,
        segment.distanceM || null,
        segment.placeType || 'unknown',
        segment.placeLabel || 'nearby',
        segment.confidence || 50
      ]
    );
    return result.lastInsertRowId;
  },

  async update(id, updates) {
    const db = getDatabase();
    const fields = [];
    const values = [];

    Object.keys(updates).forEach(key => {
      fields.push(`${key} = ?`);
      values.push(updates[key]);
    });

    values.push(id);

    await db.runAsync(
      `UPDATE segments SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  },

  async getByTimeRange(startTs, endTs) {
    const db = getDatabase();
    const result = await db.getAllAsync(
      'SELECT * FROM segments WHERE startTs <= ? AND endTs >= ? ORDER BY startTs DESC',
      [endTs, startTs]
    );
    return result;
  },

  async getByDate(date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return this.getByTimeRange(startOfDay.getTime(), endOfDay.getTime());
  },

  async getRecent(limit = 50) {
    const db = getDatabase();
    const result = await db.getAllAsync(
      'SELECT * FROM segments ORDER BY startTs DESC LIMIT ?',
      [limit]
    );
    return result;
  },

  async getAll() {
    const db = getDatabase();
    const result = await db.getAllAsync('SELECT * FROM segments ORDER BY startTs DESC');
    return result;
  },

  async getLast() {
    const db = getDatabase();
    const result = await db.getFirstAsync(
      'SELECT * FROM segments ORDER BY startTs DESC LIMIT 1'
    );
    return result;
  },

  async deleteOlderThan(ts) {
    const db = getDatabase();
    await db.runAsync('DELETE FROM segments WHERE endTs < ?', [ts]);
  }
};

export const MetaDAO = {
  async get(key) {
    const db = getDatabase();
    const result = await db.getFirstAsync(
      'SELECT value FROM meta WHERE key = ?',
      [key]
    );
    return result ? result.value : null;
  },

  async set(key, value) {
    const db = getDatabase();
    await db.runAsync(
      'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
      [key, String(value)]
    );
  }
};
