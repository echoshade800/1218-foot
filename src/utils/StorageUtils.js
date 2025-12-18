import AsyncStorage from '@react-native-async-storage/async-storage';

const USER_DATA_KEY = '@footprint_user_data';
const STORAGE_DATA_KEY = '@footprint_storage_data';

export const StorageUtils = {
  async getUserData() {
    try {
      const value = await AsyncStorage.getItem(USER_DATA_KEY);
      if (value !== null) {
        return JSON.parse(value);
      }
      return {
        name: 'User',
        onboardingComplete: false,
        createdAt: Date.now()
      };
    } catch (error) {
      console.error('Failed to get user data:', error);
      return {
        name: 'User',
        onboardingComplete: false,
        createdAt: Date.now()
      };
    }
  },

  async setUserData(data) {
    try {
      await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to set user data:', error);
    }
  },

  async getData() {
    try {
      const value = await AsyncStorage.getItem(STORAGE_DATA_KEY);
      if (value !== null) {
        return JSON.parse(value);
      }
      return {
        maxLevel: 0,
        maxScore: 0,
        bestTime: 0
      };
    } catch (error) {
      console.error('Failed to get storage data:', error);
      return {
        maxLevel: 0,
        maxScore: 0,
        bestTime: 0
      };
    }
  },

  async setData(data) {
    try {
      const currentData = await this.getData();
      const newData = { ...currentData, ...data };
      await AsyncStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(newData));
    } catch (error) {
      console.error('Failed to set storage data:', error);
    }
  },

  async clear() {
    try {
      await AsyncStorage.removeItem(USER_DATA_KEY);
      await AsyncStorage.removeItem(STORAGE_DATA_KEY);
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }
};
