export function cleanSignal(point) {
  const cleaned = { ...point };

  if (typeof cleaned.speed === 'number' && (cleaned.speed < 0 || isNaN(cleaned.speed))) {
    cleaned.speed = null;
  }

  if (typeof cleaned.heading === 'number' && (cleaned.heading < 0 || isNaN(cleaned.heading))) {
    cleaned.heading = null;
  }

  if (cleaned.accuracy && cleaned.accuracy > 100) {
    console.warn('Low accuracy point detected:', cleaned.accuracy);
  }

  return cleaned;
}

export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

export function calculateCenter(points) {
  if (!points || points.length === 0) return null;

  let totalLat = 0;
  let totalLng = 0;

  points.forEach(p => {
    totalLat += p.lat;
    totalLng += p.lng;
  });

  return {
    lat: totalLat / points.length,
    lng: totalLng / points.length
  };
}

export function calculateAverageSpeed(points) {
  if (!points || points.length === 0) return 0;

  const speeds = points.filter(p => p.speed !== null && p.speed !== undefined && p.speed >= 0);
  if (speeds.length === 0) return 0;

  const sum = speeds.reduce((acc, p) => acc + p.speed, 0);
  return sum / speeds.length;
}
