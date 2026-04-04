import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const EarningsCard = ({ earnings }) => {
  if (!earnings) return null;

  const isNegative = earnings.impactPercent < 0;
  const absPercent = Math.abs(earnings.impactPercent);
  const todayWidth = `${Math.round((earnings.todayEstimate / earnings.normalDay) * 100)}%`;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Expected Today</Text>
        <View style={[styles.impactBadge, isNegative ? styles.badgeDown : styles.badgeUp]}>
          <Text style={[styles.impactText, isNegative ? styles.textDown : styles.textUp]}>
            {isNegative ? '↓' : '↑'} {absPercent}%
          </Text>
        </View>
      </View>

      <Text style={[styles.impactReason, { color: isNegative ? '#c0392b' : '#1e7e4a' }]}>
        {isNegative ? '↓' : '↑'} {absPercent}% less earnings
      </Text>
      <Text style={styles.reason}>{earnings.impactReason}</Text>

      {/* Comparison bars */}
      <View style={styles.barsSection}>
        <View style={styles.barRow}>
          <Text style={styles.barRowLabel}>Normal day</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, styles.barNormal, { width: '100%' }]} />
          </View>
          <Text style={styles.barAmount}>₹{earnings.normalDay.toLocaleString()}</Text>
        </View>

        <View style={styles.barRow}>
          <Text style={styles.barRowLabel}>Today (est.)</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, styles.barToday, { width: todayWidth }]} />
          </View>
          <Text style={styles.barAmount}>₹{earnings.todayEstimate.toLocaleString()}</Text>
        </View>
      </View>

      <Text style={styles.note}>{earnings.note}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111',
  },
  impactBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeDown: { backgroundColor: '#fdecea' },
  badgeUp: { backgroundColor: '#e8f7ee' },
  impactText: { fontSize: 12, fontWeight: '500' },
  textDown: { color: '#c0392b' },
  textUp: { color: '#1e7e4a' },
  impactReason: {
    fontSize: 20,
    fontWeight: '500',
    marginBottom: 3,
  },
  reason: {
    fontSize: 12,
    color: '#777',
    marginBottom: 14,
  },
  barsSection: {
    gap: 8,
    marginBottom: 12,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barRowLabel: {
    fontSize: 11,
    color: '#888',
    width: 68,
  },
  barTrack: {
    flex: 1,
    height: 7,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  barNormal: { backgroundColor: '#3498db' },
  barToday: { backgroundColor: '#e74c3c' },
  barAmount: {
    fontSize: 12,
    fontWeight: '500',
    color: '#555',
    width: 50,
    textAlign: 'right',
  },
  note: {
    fontSize: 12,
    color: '#888',
    lineHeight: 18,
  },
});

export default EarningsCard;
