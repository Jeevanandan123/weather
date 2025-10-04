import React from 'react';
import { View, Text, StyleSheet, Switch, Button, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { useSettings } from '../state/SettingsContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export default function SettingsScreen({ navigation }: Props): React.JSX.Element {
  const { unit, setUnit, categories, setCategories } = useSettings();

  const toggleUnit = () => setUnit(unit === 'c' ? 'f' : 'c');
  
  const toggleCategory = (cat: string) => {
    if (categories.includes(cat)) {
      setCategories(categories.filter(c => c !== cat));
    } else {
      setCategories([...categories, cat]);
    }
  };

  const handleDone = () => {
    // Save settings and navigate back
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Temperature Unit</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Use Fahrenheit</Text>
          <Switch 
            value={unit === 'f'} 
            onValueChange={toggleUnit}
            trackColor={{ false: '#767577', true: '#81b0ff' }}
            thumbColor={unit === 'f' ? '#f5dd4b' : '#f4f3f4'}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>News Categories</Text>
        <Text style={styles.sectionSubtitle}>Select categories to include in headlines</Text>
        
        {['general', 'business', 'entertainment', 'health', 'science', 'sports', 'technology'].map(cat => (
          <View key={cat} style={styles.row}>
            <Text style={styles.label}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</Text>
            <Switch 
              value={categories.includes(cat)} 
              onValueChange={() => toggleCategory(cat)}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={categories.includes(cat) ? '#f5dd4b' : '#f4f3f4'}
            />
          </View>
        ))}
        
        {categories.length === 0 && (
          <Text style={styles.warningText}>
            No categories selected! Headlines will use 'general' as default.
          </Text>
        )}
      </View>

      <View style={styles.buttonContainer}>
        <Button title="Save & Done" onPress={handleDone} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { 
    fontSize: 24, 
    fontWeight: '700', 
    marginBottom: 24,
    textAlign: 'center'
  },
  section: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  row: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  label: { 
    fontSize: 16,
    color: '#333',
  },
  buttonContainer: {
    marginTop: 16,
    marginBottom: 32,
  },
  warningText: {
    color: '#dc3545',
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 12,
    textAlign: 'center',
  },
});