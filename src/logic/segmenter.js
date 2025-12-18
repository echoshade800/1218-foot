import { PointsDAO, SegmentsDAO } from '../db/dao';
import { calculateDistance, calculateCenter, calculateAverageSpeed } from './signalCleaner';
import { classifyPlace } from './placeClassifier';

const WINDOW_DURATION_MS = 10 * 60 * 1000;
const ANALYSIS_INTERVAL_MS = 60 * 1000;
const STAY_RADIUS_M = 120;
const STAY_MIN_DURATION_MS = 90 * 1000;
const MOVE_MIN_DURATION_MS = 90 * 1000;
const STAY_END_DISTANCE_M = 180;

let ringBuffer = [];
let currentSegment = null;
let lastAnalysisTime = 0;

export function addPointToBuffer(point) {
  ringBuffer.push(point);

  const cutoffTime = Date.now() - WINDOW_DURATION_MS;
  ringBuffer = ringBuffer.filter(p => p.ts >= cutoffTime);

  const now = Date.now();
  if (now - lastAnalysisTime >= ANALYSIS_INTERVAL_MS) {
    analyzeBuffer();
    lastAnalysisTime = now;
  }
}

function analyzeBuffer() {
  if (ringBuffer.length < 3) return;

  const recentPoints = ringBuffer.slice(-10);
  const center = calculateCenter(recentPoints);
  const avgSpeed = calculateAverageSpeed(recentPoints);

  let maxDistance = 0;
  recentPoints.forEach(p => {
    const dist = calculateDistance(center.lat, center.lng, p.lat, p.lng);
    if (dist > maxDistance) maxDistance = dist;
  });

  const isStaying = maxDistance < STAY_RADIUS_M && avgSpeed < 1.0;

  if (isStaying) {
    handleStayDetection(center);
  } else {
    handleMovementDetection();
  }
}

function handleStayDetection(center) {
  if (!currentSegment) {
    currentSegment = {
      type: 'stay',
      startTs: ringBuffer[0].ts,
      centerLat: center.lat,
      centerLng: center.lng,
      points: [...ringBuffer]
    };
  } else if (currentSegment.type === 'move') {
    finalizeSegment();
    currentSegment = {
      type: 'stay',
      startTs: Date.now(),
      centerLat: center.lat,
      centerLng: center.lng,
      points: []
    };
  } else {
    currentSegment.centerLat = center.lat;
    currentSegment.centerLng = center.lng;
    currentSegment.points = [...ringBuffer];
  }
}

function handleMovementDetection() {
  if (!currentSegment) {
    currentSegment = {
      type: 'move',
      startTs: ringBuffer[0].ts,
      points: [...ringBuffer]
    };
  } else if (currentSegment.type === 'stay') {
    const stayDuration = Date.now() - currentSegment.startTs;

    if (stayDuration >= STAY_MIN_DURATION_MS) {
      const lastCenter = { lat: currentSegment.centerLat, lng: currentSegment.centerLng };
      const currentCenter = calculateCenter(ringBuffer.slice(-5));
      const moveDistance = calculateDistance(
        lastCenter.lat,
        lastCenter.lng,
        currentCenter.lat,
        currentCenter.lng
      );

      if (moveDistance > STAY_END_DISTANCE_M) {
        finalizeSegment();
        currentSegment = {
          type: 'move',
          startTs: Date.now(),
          points: []
        };
      }
    } else {
      currentSegment.points.push(...ringBuffer);
    }
  } else {
    currentSegment.points.push(...ringBuffer);
  }
}

async function finalizeSegment() {
  if (!currentSegment) return;

  const endTs = Date.now();
  const durationMin = Math.round((endTs - currentSegment.startTs) / 60000);

  if (currentSegment.type === 'stay' && durationMin < 2) {
    currentSegment = null;
    return;
  }

  if (currentSegment.type === 'move' && durationMin < 2) {
    currentSegment = null;
    return;
  }

  const segment = {
    startTs: currentSegment.startTs,
    endTs: endTs,
    type: currentSegment.type,
    durationMin: durationMin
  };

  if (currentSegment.type === 'stay') {
    segment.centerLat = currentSegment.centerLat;
    segment.centerLng = currentSegment.centerLng;

    const classification = classifyPlace(
      segment.startTs,
      durationMin,
      segment.centerLat,
      segment.centerLng
    );
    segment.placeType = classification.type;
    segment.placeLabel = classification.label;
    segment.confidence = classification.confidence;
  } else {
    let totalDistance = 0;
    for (let i = 1; i < currentSegment.points.length; i++) {
      const p1 = currentSegment.points[i - 1];
      const p2 = currentSegment.points[i];
      totalDistance += calculateDistance(p1.lat, p1.lng, p2.lat, p2.lng);
    }
    segment.distanceM = Math.round(totalDistance);

    const avgSpeed = calculateAverageSpeed(currentSegment.points);
    if (avgSpeed > 5.0) {
      segment.placeType = 'transportation';
      segment.placeLabel = 'In Transit';
      segment.confidence = 70;
    } else {
      segment.placeType = 'walking';
      segment.placeLabel = 'Walking';
      segment.confidence = 60;
    }
  }

  try {
    await SegmentsDAO.insert(segment);
    console.log('Segment finalized:', segment.type, durationMin, 'min');
  } catch (error) {
    console.error('Failed to save segment:', error);
  }

  currentSegment = null;
}

export async function forceSegmentFinalization() {
  if (currentSegment) {
    await finalizeSegment();
  }
}

export function getCurrentSegment() {
  if (!currentSegment) return null;

  return {
    type: currentSegment.type,
    startTs: currentSegment.startTs,
    durationMs: Date.now() - currentSegment.startTs,
    centerLat: currentSegment.centerLat,
    centerLng: currentSegment.centerLng
  };
}

export async function processHistoricalData(startTs, endTs) {
  const points = await PointsDAO.getByTimeRange(startTs, endTs);

  if (points.length < 10) {
    console.log('Not enough points for processing');
    return;
  }

  ringBuffer = [];
  currentSegment = null;

  for (const point of points) {
    ringBuffer.push(point);

    const cutoffTime = point.ts - WINDOW_DURATION_MS;
    ringBuffer = ringBuffer.filter(p => p.ts >= cutoffTime);

    if (ringBuffer.length >= 10) {
      analyzeBuffer();
    }
  }

  await forceSegmentFinalization();
  console.log('Historical data processing complete');
}
