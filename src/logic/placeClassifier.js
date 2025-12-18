export function classifyPlace(startTs, durationMin, lat, lng) {
  const date = new Date(startTs);
  const hour = date.getHours();

  if (durationMin >= 360) {
    if (hour >= 22 || hour <= 6) {
      return {
        type: 'residence',
        label: 'Home Area',
        confidence: 80
      };
    } else if (hour >= 9 && hour <= 18) {
      return {
        type: 'office',
        label: 'Office Area',
        confidence: 75
      };
    }
  }

  if (durationMin >= 120 && (hour >= 9 && hour <= 18)) {
    return {
      type: 'office',
      label: 'Workplace',
      confidence: 70
    };
  }

  if (durationMin >= 30 && durationMin <= 120) {
    if (hour >= 11 && hour <= 14) {
      return {
        type: 'restaurant',
        label: 'Dining Place',
        confidence: 65
      };
    } else if (hour >= 18 && hour <= 21) {
      return {
        type: 'restaurant',
        label: 'Dinner Place',
        confidence: 65
      };
    }
  }

  if (durationMin >= 60) {
    if (hour >= 10 && hour <= 22) {
      return {
        type: 'retail',
        label: 'Shopping Area',
        confidence: 55
      };
    }
  }

  if (durationMin >= 20 && durationMin <= 90) {
    return {
      type: 'outdoor',
      label: 'Outdoor Spot',
      confidence: 50
    };
  }

  return {
    type: 'unknown',
    label: 'Nearby',
    confidence: 40
  };
}

export function formatPlaceTypeZh(type) {
  const map = {
    'office': 'Office',
    'retail': 'Shopping',
    'restaurant': 'Dining',
    'residence': 'Home',
    'outdoor': 'Outdoor',
    'transportation': 'Transit',
    'walking': 'Walking',
    'unknown': 'Unknown'
  };
  return map[type] || 'Unknown';
}
