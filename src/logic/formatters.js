export function formatDuration(minutes) {
  if (minutes < 60) {
    return `${minutes}min`;
  }

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (mins === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${mins}min`;
}

export function formatTime(timestamp) {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatDate(timestamp) {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}/${day}`;
}

export function formatFullDate(timestamp) {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isToday(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

export function isYesterday(timestamp) {
  const date = new Date(timestamp);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return date.toDateString() === yesterday.toDateString();
}

export function getDayLabel(timestamp) {
  if (isToday(timestamp)) return 'Today';
  if (isYesterday(timestamp)) return 'Yesterday';
  return formatFullDate(timestamp);
}

export function formatDistance(meters) {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

export function getActivityDescription(segment, previousSegment = null) {
  if (segment.type === 'stay') {
    const action = getStayAction(segment.placeType, segment.durationMin);
    return {
      title: action,
      place: segment.placeLabel,
      duration: formatDuration(segment.durationMin)
    };
  } else {
    const fromPlace = previousSegment && previousSegment.type === 'stay'
      ? previousSegment.placeLabel
      : 'Previous Location';

    return {
      title: 'Moving',
      place: `Left: ${fromPlace}`,
      duration: formatDuration(segment.durationMin)
    };
  }
}

function getStayAction(placeType, durationMin) {
  if (durationMin > 180) {
    if (placeType === 'office') return 'Working';
    if (placeType === 'residence') return 'Resting at Home';
  }

  if (placeType === 'office') return 'At Work';
  if (placeType === 'restaurant') return 'Dining';
  if (placeType === 'retail') return 'Shopping';
  if (placeType === 'outdoor') return 'Outdoors';
  if (placeType === 'residence') return 'At Home';

  return 'Staying';
}
