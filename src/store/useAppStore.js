import { create } from 'zustand';

const useAppStore = create((set, get) => ({
  isTracking: false,
  currentLocation: null,
  currentSegment: null,
  permissions: {
    foreground: false,
    background: false
  },
  powerMode: 'standard',
  userData: null,
  storageData: null,

  setTracking: (isTracking) => set({ isTracking }),

  setCurrentLocation: (location) => set({ currentLocation: location }),

  setCurrentSegment: (segment) => set({ currentSegment: segment }),

  setPermissions: (permissions) => set({ permissions }),

  setPowerMode: (mode) => set({ powerMode: mode }),

  setUserData: (data) => set({ userData: data }),

  setStorageData: (data) => set({ storageData: data }),

  updateStorageData: (updates) => set((state) => ({
    storageData: { ...state.storageData, ...updates }
  }))
}));

export default useAppStore;
