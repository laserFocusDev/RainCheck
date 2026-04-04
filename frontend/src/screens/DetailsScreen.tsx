import { View, Text, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import Button from '../components/Button';

type Props = NativeStackScreenProps<RootStackParamList, 'Details'>;

export default function DetailsScreen({ route, navigation }: Props) {
  const { id, title } = route.params ?? {};

  if (!id || !title) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No details available.</Text>
        <Button label="Go Back" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Item #{id}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>You've selected this destination. Enjoy your journey!</Text>
      <Button label="← Go Back" onPress={() => navigation.goBack()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', alignItems: 'center', justifyContent: 'center', padding: 32 },
  badge: { backgroundColor: '#ede9ff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 16 },
  badgeText: { fontSize: 14, fontWeight: '700', color: '#6c63ff' },
  title: { fontSize: 26, fontWeight: '800', color: '#1a1a2e', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 40 },
  errorText: { fontSize: 16, color: '#e74c3c', marginBottom: 24 },
});