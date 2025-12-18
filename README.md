# Footprint - Automatic Location Tracker

**One sentence:** Automatically record your movement footprint and visualize your journey with smart activity timeline cards.

Footprint is an Expo React Native app that automatically tracks your location in the background, analyzes your movement patterns, and generates a beautiful timeline showing where you've been and what you've been doing.

## Features

- **Background GPS Tracking**: Continuous location recording with configurable sampling rates (1 second foreground, 5-15 seconds background)
- **Accelerometer Data**: Motion sensor tracking for enhanced activity detection
- **Smart Segmentation**: Automatically detects "stay" and "move" segments with place type classification
- **Timeline Visualization**: Beautiful cards showing your daily activities with time, duration, and locations
- **Interactive Map**: Real-time polyline display of your current and historical tracks
- **Statistics Dashboard**: View your movement patterns by day, week, and month
- **Local-First**: All data stored locally on your device using SQLite
- **Import/Export**: Easily backup and restore your data as JSON files
- **Power Management**: Standard and low-power modes to balance accuracy with battery life

## Tech Stack

- **Framework**: Expo SDK 54.0.10
- **Language**: JavaScript (ES6+)
- **Navigation**: expo-router (Tab + Stack)
- **Database**: expo-sqlite
- **Storage**: @react-native-async-storage/async-storage
- **State Management**: zustand
- **Location**: expo-location + expo-task-manager
- **Sensors**: expo-sensors
- **Maps**: react-native-maps
- **UI Components**: React Native core + expo-linear-gradient

## Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# For iOS
npm run dev -- --ios

# For Android
npm run dev -- --android

# For Web (limited functionality)
npm run dev -- --web
```

## Project Structure

```
project/
├── app/
│   ├── _layout.tsx              # Root layout with initialization
│   ├── onboarding.js            # First-time user experience
│   ├── (tabs)/
│   │   ├── _layout.js           # Tab navigation setup
│   │   ├── index.js             # Redirect to map
│   │   ├── map.js               # Map view with real-time tracking
│   │   ├── timeline.js          # Activity timeline cards
│   │   ├── stats.js             # Statistics dashboard
│   │   └── settings.js          # Settings and data management
│   └── +not-found.tsx           # 404 page
├── src/
│   ├── db/
│   │   ├── schema.js            # SQLite database initialization
│   │   └── dao.js               # Data Access Objects (PointsDAO, SegmentsDAO, etc.)
│   ├── tracking/
│   │   ├── locationTracker.js   # Foreground and background location tracking
│   │   └── accelerometerTracker.js  # Motion sensor tracking
│   ├── logic/
│   │   ├── signalCleaner.js     # GPS signal cleaning and validation
│   │   ├── segmenter.js         # Stay/move detection algorithm
│   │   ├── placeClassifier.js   # Place type classification
│   │   └── formatters.js        # Date, time, duration formatters
│   ├── components/
│   │   ├── StatusCard.js        # Top status card (stay/move)
│   │   └── SegmentCard.js       # Timeline activity card
│   ├── store/
│   │   └── useAppStore.js       # Global state management
│   └── utils/
│       ├── StorageUtils.js      # AsyncStorage wrapper
│       └── exportImport.js      # Data backup and restore
├── assets/
│   └── images/                  # App icons and images
├── app.json                     # Expo configuration with permissions
├── package.json                 # Dependencies
└── README.md                    # This file
```

## Key Modules

### Database (src/db/)

**schema.js**: Creates and initializes SQLite database with the following tables:
- `points`: Raw GPS coordinates with timestamp, accuracy, speed, heading
- `accel`: Accelerometer samples (x, y, z) with timestamp
- `segments`: Analyzed activity segments (stay/move) with place classification
- `meta`: App metadata and settings

**dao.js**: Provides CRUD operations for all tables with transaction support.

### Tracking (src/tracking/)

**locationTracker.js**:
- Manages foreground location tracking (watchPositionAsync)
- Handles background location tasks (TaskManager)
- Configurable sampling rates: standard (5s) vs low-power (15s)
- Graceful fallback for platform limitations

**accelerometerTracker.js**:
- Continuous accelerometer data collection
- App state monitoring (foreground/background)
- Note: Background accelerometer collection is limited by system constraints

### Logic (src/logic/)

**segmenter.js**:
- Ring buffer algorithm for sliding window analysis
- Stay detection: radius < 120m, speed < 1.0 m/s, duration ≥ 90s
- Move detection: continuous movement ≥ 90s
- Anti-fragmentation: prevents excessive segment splitting

**placeClassifier.js**:
- Time-based heuristics for place type detection
- Categories: office, restaurant, retail, residence, outdoor, transportation
- Confidence scoring for classification accuracy

**signalCleaner.js**:
- GPS signal validation and cleaning
- Speed/heading normalization
- Distance and center calculation utilities

**formatters.js**:
- Human-readable time and duration formatting
- Date grouping (today/yesterday/date)
- Activity description generation

### Components

**StatusCard.js**:
- Always visible at top of map screen
- Two modes:
  - Stay: Shows activity, place name, duration
  - Move: Shows "Moving", departure place, duration
- Real-time duration updates

**SegmentCard.js**:
- Timeline card for each activity segment
- Visual timeline with dots and lines
- Color-coded: blue for stays, green for moves
- Displays time, place, duration

## Data Model

### Points Table
```sql
id, ts, lat, lng, accuracy, speed, heading, provider, isBackground
```

### Segments Table
```sql
id, startTs, endTs, type, durationMin, centerLat, centerLng,
distanceM, placeType, placeLabel, confidence
```

### Meta Table
```sql
key, value
-- schemaVersion, lastExportTs, powerMode
```

## Usage

### First Launch
1. Complete onboarding flow
2. Grant location permissions (foreground + background)
3. Start tracking from Map tab

### Map Screen
- **Start/Stop Button**: Begin or end tracking session
- **Center Button**: Focus map on current location
- **Status Card**: Shows current activity (always visible)
- **Polyline**: Blue line showing your recent path

### Timeline Screen
- View all activity segments grouped by date
- Switch between Day/Month/Year views
- Pull to refresh for latest data
- Color-coded cards for stays (blue) vs moves (green)

### Stats Screen
- Today, 7-day, and 30-day summaries
- Total stays, moves, distance, duration
- Refresh to update statistics

### Settings Screen
- **Permissions**: Check location permission status
- **Low Power Mode**: Toggle between standard and low-power tracking
- **Export**: Save all data or last 30 days as JSON
- **Import**: Restore data from JSON file
- **Clear Data**: Reset all tracking data (with confirmation)

## Background Tracking

### iOS
- Requires "Always Allow" location permission
- Background tracking works with `UIBackgroundModes: ["location"]`
- System may limit updates during low power mode
- Foreground service notification required on iOS 14+

### Android
- Requires `ACCESS_BACKGROUND_LOCATION` permission
- Foreground service keeps tracking active
- Persistent notification required
- May be restricted by battery optimization settings

### Web
- Background tracking NOT supported
- Foreground tracking available but limited
- Graceful degradation with helpful messages

## Battery Considerations

Background location tracking is battery-intensive. Recommendations:

- **Standard Mode**: Best accuracy, higher battery consumption (GPS every 5s)
- **Low Power Mode**: Reduced accuracy, better battery life (GPS every 15s)
- **Manual Control**: Stop tracking when not needed
- **System Limits**: iOS and Android may throttle background updates

Expected battery impact:
- Standard mode: 15-25% per day (continuous tracking)
- Low power mode: 8-15% per day (continuous tracking)

## Export/Import Format

```json
{
  "version": "1.0",
  "schemaVersion": "1",
  "exportedAt": 1234567890000,
  "rangeInDays": "all",
  "data": {
    "points": [...],
    "segments": [...],
    "accel": [...]
  },
  "settings": {
    "powerMode": "standard"
  }
}
```

## Extending the App

### Adding New Place Types
Edit `src/logic/placeClassifier.js` to add classification rules based on:
- Time of day
- Duration of stay
- Day of week
- Future: POI data, reverse geocoding

### Improving Segmentation
Modify `src/logic/segmenter.js` to adjust:
- Stay radius threshold (currently 120m)
- Stay minimum duration (currently 90s)
- Movement detection speed (currently 1.0 m/s)
- Window size (currently 10 minutes)

### Adding Reverse Geocoding
1. Integrate a geocoding service (Google Maps, Mapbox, OpenStreetMap)
2. Update `placeClassifier.js` to fetch address data
3. Store address in `segments.placeLabel`
4. Handle API rate limits and offline scenarios

### Custom Visualizations
- Add heatmap visualization in `map.js`
- Create weekly/monthly summary views
- Generate PDF reports from timeline data
- Add data analysis charts with react-native-chart-kit

### Sharing Features
- Share timeline cards as images (react-native-view-shot)
- Export data to GPX/KML formats
- Social media integration
- Friend location sharing (requires backend)

### Offline Capabilities
- Queue failed API calls
- Sync when network available
- Cache map tiles (react-native-offline-maps)

### Advanced Analytics
- Machine learning for better place detection
- Commute pattern recognition
- Anomaly detection (unusual locations)
- Privacy-preserving analytics

## Known Limitations

1. **Web Platform**: Background tracking and accelerometer not fully supported
2. **System Constraints**: OS may throttle background updates to save battery
3. **GPS Accuracy**: Indoor locations may have poor accuracy (>100m)
4. **Place Detection**: First version uses basic heuristics, no real POI data
5. **Data Size**: Large datasets may slow UI; consider implementing pagination
6. **No Cloud Sync**: All data is local; no cross-device synchronization
7. **Accelerometer Background**: Limited by system on both iOS and Android
8. **Battery Drain**: Continuous tracking significantly impacts battery life

## Troubleshooting

### Tracking Not Working
- Check location permissions in system settings
- Ensure app has background location access
- Verify battery optimization is disabled for the app (Android)
- Check foreground service notification is visible (Android)

### Segments Not Appearing
- Segments require minimum 90 seconds of data
- Ensure GPS accuracy is reasonable (<100m)
- Check database for raw points: Settings → Stats
- May need to adjust segmentation thresholds

### High Battery Drain
- Enable low power mode in Settings
- Stop tracking when not needed
- Check for other apps using location
- Consider device-specific power management settings

### Data Export Fails
- Check storage permissions
- Ensure sufficient disk space
- Try exporting smaller date range (30 days)
- Check app logs for specific errors

### Import Fails
- Verify JSON file format matches export structure
- Check schema version compatibility
- Ensure file is not corrupted
- Try with smaller dataset first

## Next Steps

Here are 10+ suggestions for future enhancements:

1. **POI Integration**: Use reverse geocoding API to get real place names (Google Maps, Mapbox, etc.)
2. **Cloud Backup**: Optional cloud sync to Firebase or custom backend for cross-device data
3. **Social Features**: Share footprints with friends, see aggregated heatmaps
4. **Privacy Zones**: Define areas to exclude from tracking (home, sensitive locations)
5. **Geofencing**: Set up alerts when entering/leaving specific areas
6. **Commute Detection**: Automatically identify regular routes and predict destinations
7. **Activity Classification**: Detect walking, running, cycling, driving using accelerometer + GPS
8. **Photo Integration**: Attach photos to locations, create photo timeline
9. **Health Integration**: Export to Apple Health or Google Fit
10. **Optimize Storage**: Compress old data, implement data retention policies
11. **Predictive Analytics**: "You usually leave work around 6pm" insights
12. **Widget Support**: Home screen widget showing current activity
13. **Apple Watch / Wear OS**: Companion app for quick status and control
14. **Multi-language**: Internationalization for global users
15. **Accessibility**: VoiceOver support, larger text options
16. **Dark/Light Theme**: User preference for UI theme (currently dark only)

## Development Notes

- **TypeScript Migration**: Project uses JavaScript but can be converted to TypeScript for better type safety
- **Testing**: Add Jest unit tests for segmentation logic and data access layers
- **Performance**: Consider virtualization for long timeline lists (FlatList optimization)
- **Error Tracking**: Integrate Sentry or similar for production error monitoring
- **Analytics**: Add privacy-respecting analytics (Expo Analytics, Plausible)

## License

MIT License - Use freely, no warranty provided.

## Support

For issues, questions, or contributions, please refer to the project repository or contact the development team.

---

**Important Privacy Note**: This app stores all data locally on your device. No data is transmitted to external servers unless you explicitly use the export/share features. Always review exported files before sharing to ensure they don't contain sensitive location information.
