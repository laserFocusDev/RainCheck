import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { fetchProfile } from '../services/api';

const ProfileRow = ({ label, value, toggle, toggled, onToggle }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    {toggle ? (
      <Switch
        value={toggled}
        onValueChange={onToggle}
        trackColor={{ false: '#ddd', true: '#1a6fad' }}
        thumbColor="#fff"
      />
    ) : (
      <Text style={styles.rowValue}>{value}</Text>
    )}
  </View>
);

const ProfileScreen = () => {
  const [profile, setProfile] = useState(null);
  const [notifications, setNotifications] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile()
      .then((p) => {
        setProfile(p);
        setNotifications({ ...p.notifications });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const toggleNotif = (key) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading || !profile) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a6fad" />
        <Text style={styles.loadingText}>Loading profile…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{profile.initials}</Text>
        </View>
        <View>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.city}>
            {profile.city}, {profile.state}
          </Text>
          {profile.verified && (
            <Text style={styles.verified}>✓ Verified delivery partner</Text>
          )}
        </View>
      </View>

      {/* Work preferences */}
      <Text style={styles.sectionLabel}>WORK PREFERENCES</Text>
      <View style={styles.section}>
        <ProfileRow label="City" value={profile.city} />
        <ProfileRow label="Preferred hours" value={profile.preferredHours} />
        <ProfileRow label="Vehicle type" value={profile.vehicle} />
        <ProfileRow label="Platform" value={profile.platforms} />
      </View>

      {/* Notifications */}
      <Text style={styles.sectionLabel}>NOTIFICATIONS</Text>
      <View style={styles.section}>
        <ProfileRow
          label="Rain alerts"
          toggle
          toggled={notifications.rainAlerts}
          onToggle={() => toggleNotif('rainAlerts')}
        />
        <ProfileRow
          label="Govt. advisories"
          toggle
          toggled={notifications.govtAdvisories}
          onToggle={() => toggleNotif('govtAdvisories')}
        />
        <ProfileRow
          label="Flood warnings"
          toggle
          toggled={notifications.floodWarnings}
          onToggle={() => toggleNotif('floodWarnings')}
        />
        <ProfileRow
          label="Earnings insights"
          toggle
          toggled={notifications.earningsInsights}
          onToggle={() => toggleNotif('earningsInsights')}
        />
      </View>

      {/* Account */}
      <Text style={styles.sectionLabel}>ACCOUNT</Text>
      <View style={styles.section}>
        <ProfileRow label="App version" value={`RainCheck v${profile.appVersion}`} />
        <ProfileRow label="Data since" value={profile.memberSince} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          RainCheck helps delivery workers make smarter decisions.{'\n'}
          Stay safe. Earn smart. 🌧️
        </Text>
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
  header: {
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.08)',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1a6fad',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '500',
    color: '#fff',
  },
  name: {
    fontSize: 18,
    fontWeight: '500',
    color: '#111',
  },
  city: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  verified: {
    fontSize: 11,
    color: '#1e7e4a',
    marginTop: 3,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#999',
    letterSpacing: 0.8,
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 4,
  },
  section: {
    backgroundColor: '#fff',
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  rowLabel: {
    fontSize: 14,
    color: '#111',
  },
  rowValue: {
    fontSize: 14,
    color: '#777',
  },
  footer: {
    padding: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default ProfileScreen;
