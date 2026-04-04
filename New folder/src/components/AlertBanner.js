import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const SEVERITY_CONFIG = {
  critical: {
    stripeColor: '#e74c3c',
    badgeBackground: '#fdecea',
    badgeTextColor: '#c0392b',
    badgeLabel: 'Critical',
  },
  warning: {
    stripeColor: '#f39c12',
    badgeBackground: '#fef3e2',
    badgeTextColor: '#d4801a',
    badgeLabel: 'Warning',
  },
  info: {
    stripeColor: '#27ae60',
    badgeBackground: '#e8f7ee',
    badgeTextColor: '#1e7e4a',
    badgeLabel: 'Info',
  },
};

const AlertBanner = ({ alert }) => {
  if (!alert) return null;

  const config = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info;

  return (
    <View style={styles.container}>
      <View style={[styles.stripe, { backgroundColor: config.stripeColor }]} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {alert.title}
          </Text>
          <View style={[styles.badge, { backgroundColor: config.badgeBackground }]}>
            <Text style={[styles.badgeText, { color: config.badgeTextColor }]}>
              {config.badgeLabel}
            </Text>
          </View>
        </View>
        <Text style={styles.description}>{alert.description}</Text>
        <Text style={styles.time}>{alert.time}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  stripe: {
    height: 4,
    width: '100%',
  },
  body: {
    padding: 14,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111',
    flex: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '500',
  },
  description: {
    fontSize: 13,
    color: '#555',
    lineHeight: 19,
  },
  time: {
    fontSize: 11,
    color: '#aaa',
    marginTop: 8,
  },
});

export default AlertBanner;
