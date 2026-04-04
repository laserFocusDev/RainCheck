import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const RISK_CONFIG = {
  HIGH: {
    barColor: '#e74c3c',
    badgeBackground: '#fdecea',
    badgeText: '#c0392b',
    recBackground: '#fdecea',
    recText: '#c0392b',
    recIcon: '🚫',
  },
  MEDIUM: {
    barColor: '#f39c12',
    badgeBackground: '#fef3e2',
    badgeText: '#d4801a',
    recBackground: '#fef3e2',
    recText: '#d4801a',
    recIcon: '⚠️',
  },
  LOW: {
    barColor: '#27ae60',
    badgeBackground: '#e8f7ee',
    badgeText: '#1e7e4a',
    recBackground: '#e8f7ee',
    recText: '#1e7e4a',
    recIcon: '✅',
  },
};

const RiskIndicator = ({ risk }) => {
  if (!risk) return null;

  const config = RISK_CONFIG[risk.level] || RISK_CONFIG.LOW;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.label}>Current Risk Level</Text>
        <View style={[styles.badge, { backgroundColor: config.badgeBackground }]}>
          <Text style={[styles.badgeText, { color: config.badgeText }]}>{risk.level}</Text>
        </View>
      </View>

      {/* Risk bar */}
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            { width: `${risk.score}%`, backgroundColor: config.barColor },
          ]}
        />
      </View>
      <View style={styles.barLabels}>
        <Text style={styles.barLabel}>Low</Text>
        <Text style={styles.barLabel}>Medium</Text>
        <Text style={styles.barLabel}>High</Text>
      </View>

      {/* Recommendation */}
      <View style={[styles.recommendation, { backgroundColor: config.recBackground }]}>
        <Text style={styles.recIcon}>{config.recIcon}</Text>
        <View style={styles.recContent}>
          <Text style={[styles.recText, { color: config.recText }]}>
            {risk.recommendation}
          </Text>
          <Text style={styles.recDetail}>{risk.recommendationDetail}</Text>
        </View>
      </View>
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
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    color: '#666',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  barTrack: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  barLabel: {
    fontSize: 10,
    color: '#999',
  },
  recommendation: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
    gap: 10,
  },
  recIcon: {
    fontSize: 20,
    marginTop: 1,
  },
  recContent: {
    flex: 1,
  },
  recText: {
    fontSize: 14,
    fontWeight: '500',
  },
  recDetail: {
    fontSize: 12,
    color: '#777',
    marginTop: 3,
    lineHeight: 17,
  },
});

export default RiskIndicator;
