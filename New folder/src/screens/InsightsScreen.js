import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { fetchInsights } from '../services/api';

const BAR_MAX_HEIGHT = 80;

const WeekBar = ({ item, maxVal }) => {
  const normalHeight = Math.round((item.normal / maxVal) * BAR_MAX_HEIGHT);
  const actualHeight =
    item.actual !== null
      ? Math.round((item.actual / maxVal) * BAR_MAX_HEIGHT)
      : 0;
  const barColor = item.hasRain ? '#e74c3c' : '#3498db';

  return (
    <View style={weekStyles.wrap}>
      <View style={[weekStyles.barsRow, { height: BAR_MAX_HEIGHT }]}>
        <View
          style={[
            weekStyles.bar,
            { height: normalHeight, backgroundColor: '#b8d4ec' },
          ]}
        />
        {item.actual !== null ? (
          <View
            style={[
              weekStyles.bar,
              { height: actualHeight, backgroundColor: barColor },
            ]}
          />
        ) : (
          <View style={[weekStyles.bar, { height: normalHeight, backgroundColor: '#eee' }]}>
            <Text style={weekStyles.todayMark}>?</Text>
          </View>
        )}
      </View>
      <Text style={weekStyles.dayLabel}>{item.day}</Text>
    </View>
  );
};

const weekStyles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    justifyContent: 'center',
  },
  bar: {
    width: 9,
    borderRadius: 3,
  },
  dayLabel: {
    fontSize: 10,
    color: '#888',
  },
  todayMark: {
    fontSize: 7,
    color: '#aaa',
    alignSelf: 'center',
    marginTop: 2,
  },
});

const InsightsScreen = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInsights()
      .then(setInsights)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !insights) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a6fad" />
        <Text style={styles.loadingText}>Loading insights…</Text>
      </View>
    );
  }

  const maxVal = Math.max(...insights.weeklyData.map((d) => d.normal));
  const { stats, bestTimes, tip, monthlyWarning } = insights;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Weekly Chart */}
      <Text style={styles.sectionLabel}>WEEKLY EARNINGS VS WEATHER</Text>
      <View style={styles.card}>
        <Text style={styles.cardSubtitle}>This week · Chennai</Text>
        <View style={styles.barsContainer}>
          {insights.weeklyData.map((item) => (
            <WeekBar key={item.day} item={item} maxVal={maxVal} />
          ))}
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#b8d4ec' }]} />
            <Text style={styles.legendText}>Normal</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#3498db' }]} />
            <Text style={styles.legendText}>Clear day</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#e74c3c' }]} />
            <Text style={styles.legendText}>Rain day</Text>
          </View>
        </View>
      </View>

      {/* Key stats */}
      <Text style={styles.sectionLabel}>KEY INSIGHTS</Text>
      <View style={styles.card}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: '#c0392b' }]}>
              {stats.rainImpactPercent}%
            </Text>
            <Text style={styles.statLabel}>earnings during heavy rain</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: '#1e7e4a' }]}>
              +{stats.lightRainSurge}%
            </Text>
            <Text style={styles.statLabel}>surge pay in light drizzle</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{stats.rainDaysThisWeek} days</Text>
            <Text style={styles.statLabel}>rain days this week</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>
              ₹{stats.totalWeeklyEarnings.toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>total earned this week</Text>
          </View>
        </View>
      </View>

      {/* Best times */}
      <Text style={styles.sectionLabel}>BEST TIMES TO WORK</Text>
      <View style={styles.card}>
        <Text style={styles.cardSubtitle}>Based on your past 4 weeks</Text>
        <View style={styles.bestTimeRow}>
          <Text style={styles.bestTimeLabel}>Today:</Text>
          <View style={styles.timeSlot}>
            <Text style={styles.timeSlotText}>{bestTimes.today}</Text>
          </View>
        </View>
        <View style={[styles.bestTimeRow, { marginTop: 8 }]}>
          <Text style={styles.bestTimeLabel}>Peak zone:</Text>
          <View style={[styles.timeSlot, styles.timeSlotBlue]}>
            <Text style={[styles.timeSlotText, { color: '#1a5fa8' }]}>
              {bestTimes.peakZone}
            </Text>
          </View>
        </View>
        <View style={styles.tipBox}>
          <Text style={styles.tipIcon}>💡</Text>
          <Text style={styles.tipText}>{tip}</Text>
        </View>
      </View>

      {/* Monthly overview */}
      <Text style={styles.sectionLabel}>MONTHLY OVERVIEW</Text>
      <View style={styles.card}>
        <Text style={styles.cardSubtitle}>March 2026</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>₹18,400</Text>
            <Text style={styles.statLabel}>total earned</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>8 days</Text>
            <Text style={styles.statLabel}>rain-affected</Text>
          </View>
        </View>
        <View style={[styles.tipBox, styles.tipBoxAmber]}>
          <Text style={styles.tipIcon}>⚡</Text>
          <Text style={[styles.tipText, { color: '#d4801a' }]}>{monthlyWarning}</Text>
        </View>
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#888',
    marginBottom: 12,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  legend: {
    flexDirection: 'row',
    gap: 14,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 11,
    color: '#888',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#f7f7f7',
    borderRadius: 10,
    padding: 12,
  },
  statVal: {
    fontSize: 22,
    fontWeight: '500',
    color: '#111',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 3,
    lineHeight: 16,
  },
  bestTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bestTimeLabel: {
    fontSize: 13,
    color: '#888',
    width: 70,
  },
  timeSlot: {
    backgroundColor: '#e8f7ee',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  timeSlotBlue: {
    backgroundColor: '#e8f4fd',
  },
  timeSlotText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1e7e4a',
  },
  tipBox: {
    backgroundColor: '#e8f4fd',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  tipBoxAmber: {
    backgroundColor: '#fef3e2',
  },
  tipIcon: {
    fontSize: 14,
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: '#1a5fa8',
    lineHeight: 19,
  },
});

export default InsightsScreen;
