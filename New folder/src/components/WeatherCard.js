import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const WeatherCard = ({ weather }) => {
  if (!weather) return null;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View>
          <View style={styles.tempRow}>
            <Text style={styles.temp}>{weather.temperature}</Text>
            <Text style={styles.unit}>°C</Text>
          </View>
          <Text style={styles.condition}>{weather.condition}</Text>
          <Text style={styles.updated}>Updated {weather.updatedAt}</Text>
        </View>
        <Text style={styles.icon}>{weather.icon}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Text style={styles.metaValue}>{weather.humidity}%</Text>
          <Text style={styles.metaLabel}>Humidity</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaValue}>{weather.windSpeed} km/h</Text>
          <Text style={styles.metaLabel}>Wind</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaValue}>{weather.rainfall}mm/h</Text>
          <Text style={styles.metaLabel}>Rainfall</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaValue}>{weather.visibility} km</Text>
          <Text style={styles.metaLabel}>Visibility</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    padding: 18,
    background: undefined,
    backgroundColor: '#1a5fa8',
    // Gradient workaround: use expo-linear-gradient in production
    // <LinearGradient colors={['#1a5fa8', '#3498db']} style={styles.card}>
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  temp: {
    fontSize: 56,
    fontWeight: '300',
    color: '#fff',
    lineHeight: 60,
  },
  unit: {
    fontSize: 24,
    fontWeight: '300',
    color: 'rgba(255,255,255,0.85)',
    marginTop: 8,
  },
  condition: {
    fontSize: 17,
    fontWeight: '500',
    color: '#fff',
    marginTop: 2,
  },
  updated: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 3,
  },
  icon: {
    fontSize: 54,
    lineHeight: 60,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginVertical: 14,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaItem: {
    alignItems: 'center',
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#fff',
  },
  metaLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
});

export default WeatherCard;
