import * as SQLite from 'expo-sqlite';

let db = null;

export async function initDatabase() {
  if (db) return db;

  try {
    db = await SQLite.openDatabaseAsync('footprint.db');

    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS points (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        accuracy REAL,
        speed REAL,
        heading REAL,
        provider TEXT DEFAULT 'gps',
        isBackground INTEGER DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_points_ts ON points(ts);

      CREATE TABLE IF NOT EXISTS accel (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        x REAL NOT NULL,
        y REAL NOT NULL,
        z REAL NOT NULL,
        isBackground INTEGER DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_accel_ts ON accel(ts);

      CREATE TABLE IF NOT EXISTS segments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        startTs INTEGER NOT NULL,
        endTs INTEGER NOT NULL,
        type TEXT NOT NULL,
        durationMin INTEGER NOT NULL,
        centerLat REAL,
        centerLng REAL,
        distanceM REAL,
        placeType TEXT DEFAULT 'unknown',
        placeLabel TEXT DEFAULT 'nearby',
        confidence INTEGER DEFAULT 50
      );

      CREATE INDEX IF NOT EXISTS idx_segments_startTs ON segments(startTs);
      CREATE INDEX IF NOT EXISTS idx_segments_endTs ON segments(endTs);

      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);

    const result = await db.getFirstAsync('SELECT value FROM meta WHERE key = ?', ['schemaVersion']);
    if (!result) {
      await db.runAsync('INSERT INTO meta (key, value) VALUES (?, ?)', ['schemaVersion', '1']);
      await db.runAsync('INSERT INTO meta (key, value) VALUES (?, ?)', ['lastExportTs', '0']);
      await db.runAsync('INSERT INTO meta (key, value) VALUES (?, ?)', ['powerMode', 'standard']);
    }

    console.log('Database initialized successfully');
    return db;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export async function resetDatabase() {
  const database = getDatabase();
  await database.execAsync(`
    DELETE FROM points;
    DELETE FROM accel;
    DELETE FROM segments;
  `);
  console.log('Database reset successfully');
}
