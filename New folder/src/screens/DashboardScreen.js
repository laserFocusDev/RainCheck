import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import WeatherCard from '../components/WeatherCard';
import RiskIndicator from '../components/RiskIndicator';
import EarningsCard from '../components/EarningsCard';
import {
  fetchWeather,
  fetchRisk,
  mockEarnings,
  mockAreaStatus,
} from '../services/api';

const AREA_DOT_COLORS = {
  high: '#e74c3c',
  medium: '#f39c12',
  low: '#27ae60',
};

const DashboardScreen = () => {
  const [weather, setWeather] = useState(null);
  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [w, r] = await Promise.all([fetchWeather(), fetchRisk()]);
      setWeather(w);
      setRisk(r);
    } catch (e) {
      console.error('Dashboard load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a6fad" />
        <Text style={styles.loadingText}>Checking conditions…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#1a6fad"
        />
      }
    >
      {/* Weather Card */}
      <WeatherCard weather={weather} />

      {/* Risk Indicator */}
      <Text style={styles.sectionLabel}>RISK ASSESSMENT</Text>
      <RiskIndicator risk={risk} />

      {/* Earnings Card */}
      <Text style={styles.sectionLabel}>EARNINGS IMPACT</Text>
      <EarningsCard earnings={mockEarnings} />

      {/* Area Status */}
      <Text style={styles.sectionLabel}>AREA STATUS</Text>
      <View style={styles.areaCard}>
        {mockAreaStatus.map((item, index) => (
          <View
            key={item.id}
            style={[
              styles.areaItem,
              index < mockAreaStatus.length - 1 && styles.areaItemBorder,
            ]}
          >
            <View
              style={[
                styles.areaDot,
                { backgroundColor: AREA_DOT_COLORS[item.severity] },
              ]}
            />
            <View style={styles.areaTextWrap}>
              <Text style={styles.areaText}>{item.text}</Text>
              <Text style={styles.areaSub}>{item.sub}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#888',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#999',
    letterSpacing: 0.8,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 6,
  },
  areaCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  areaItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    gap: 10,
  },
  areaItemBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.07)',
  },
  areaDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  areaTextWrap: {
    flex: 1,
  },
  areaText: {
    fontSize: 13,
    color: '#111',
    lineHeight: 19,
  },
  areaSub: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },
});

export default DashboardScreen;
