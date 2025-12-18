import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StorageUtils } from '../src/utils/StorageUtils';
import useAppStore from '../src/store/useAppStore';

export default function OnboardingScreen() {
  const router = useRouter();
  const { setUserData } = useAppStore();
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: 'footsteps',
      title: 'Welcome to Footprint',
      description: 'Automatically track your daily movements and visualize your journey',
      color: '#4A90E2'
    },
    {
      icon: 'location',
      title: 'Background Location',
      description: 'We need location permission to track your footprint. Your data stays on your device.',
      color: '#52C41A'
    },
    {
      icon: 'time',
      title: 'Timeline View',
      description: 'See your daily activities organized into stays and movements with smart detection',
      color: '#FFA940'
    },
    {
      icon: 'battery-half',
      title: 'Battery Conscious',
      description: 'Choose between standard and low-power mode. Background tracking may consume battery.',
      color: '#E74C3C'
    }
  ];

  async function handleComplete() {
    try {
      const userData = await StorageUtils.getUserData();
      userData.onboardingComplete = true;
      await StorageUtils.setUserData(userData);
      setUserData(userData);
      router.replace('/(tabs)');
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      router.replace('/(tabs)');
    }
  }

  function handleNext() {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  }

  function handleSkip() {
    handleComplete();
  }

  const step = steps[currentStep];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          {currentStep > 0 && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setCurrentStep(currentStep - 1)}
            >
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <LinearGradient
            colors={[step.color + '33', step.color + '11']}
            style={styles.iconContainer}
          >
            <Ionicons name={step.icon} size={80} color={step.color} />
          </LinearGradient>

          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.description}>{step.description}</Text>

          <View style={styles.indicators}>
            {steps.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.indicator,
                  index === currentStep && styles.indicatorActive
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.button} onPress={handleNext}>
            <Text style={styles.buttonText}>
              {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
            </Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000'
  },
  scrollContent: {
    flex: 1
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20
  },
  backButton: {
    padding: 8
  },
  skipButton: {
    padding: 8
  },
  skipText: {
    fontSize: 16,
    color: '#888',
    fontWeight: '600'
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40
  },
  iconContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16
  },
  description: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center'
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#333',
    marginHorizontal: 4
  },
  indicatorActive: {
    width: 24,
    backgroundColor: '#4A90E2'
  },
  footer: {
    paddingHorizontal: 40,
    paddingBottom: 40
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4A90E2',
    paddingVertical: 16,
    borderRadius: 12
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginRight: 8
  }
});
