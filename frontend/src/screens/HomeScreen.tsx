import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const ITEMS = [
  { id: 1, title: 'Explore the Mountains' },
  { id: 2, title: 'Visit the Ocean' },
  { id: 3, title: 'Walk Through the Forest' },
  { id: 4, title: 'Discover the Desert' },
  { id: 5, title: 'Climb the Glacier' },
];

export default function HomeScreen({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Choose a Destination</Text>
      <FlatList
        data={ITEMS}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('Details', { id: item.id, title: item.title })}
          >
            <Text style={styles.cardId}>#{item.id}</Text>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  heading: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginHorizontal: 20, marginTop: 24, marginBottom: 16 },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  cardId: { fontSize: 13, fontWeight: '600', color: '#6c63ff', width: 32 },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '500', color: '#1a1a2e' },
  arrow: { fontSize: 22, color: '#aaa', marginLeft: 8 },
});