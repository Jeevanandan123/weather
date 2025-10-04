import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Button, 
  FlatList, 
  Linking, 
  ActivityIndicator, 
  PermissionsAndroid, 
  Platform, 
  Alert,
  Image,
  TouchableOpacity,
  BackHandler
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import Geolocation from 'react-native-geolocation-service';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { useSettings } from '../state/SettingsContext';
import { fetchCurrentWeather, fetchForecast } from '../services/weatherService';
import { fetchNews, NewsItem } from '../services/newsService';
import reverseGeoCodeService from '../services/reverseGeocodeService';
import { filterNewsByWeather } from '../utils/newsFilter';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props): React.JSX.Element {
  const { unit, categories } = useSettings();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tempC, setTempC] = useState<number | null>(null);
  const [condition, setCondition] = useState<string>('');
  const [forecast, setForecast] = useState<{ date: string; tempC: number; condition: string }[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [locationTitle, setLocationTitle] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [locationSkipped, setLocationSkipped] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);

  const displayTemp = (c: number | null): string => {
    if (c == null) return '-';
    if (unit === 'c') return `${Math.round(c)}°C`;
    return `${Math.round(c * 9/5 + 32)}°F`;
  };



  // Check if location services are enabled
  const checkLocationServices = (): Promise<boolean> => {
    return new Promise((resolve) => {
      Geolocation.getCurrentPosition(
        () => resolve(true),
        (error) => {
          console.log('[Location Services Check] error:', error);
          resolve(false);
        },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 10000 }
      );
    });
  };

  // const fetchHeadlinesOnly = async () => {
  //   try {
  //     const headlines = await fetchNews(categories);
  //     console.log('[News] headlines (no location)', headlines?.length);
  //     setNews(headlines);
  //     setLocationSkipped(true);
  //   } catch (ne: any) {
  //     console.log('[News] error (no location)', ne);
  //     setError(ne?.message ?? 'Failed to load news');
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const fetchHeadlinesOnly = async () => {
  try {
    console.log('[News] Fetching headlines without location');
    
    // Ensure we always have at least 'general' category
    const categoriesToUse = categories.length > 0 ? categories : ['general'];
    
    const headlines = await fetchNews(categoriesToUse);
    console.log('[News] headlines (no location)', headlines?.length);
    setNews(headlines);
    setLocationSkipped(true);
    setError(null);
  } catch (ne: any) {
    console.log('[News] error (no location)', ne);
    setError(ne?.message ?? 'Failed to load news');
    
    // Even if fetch fails, set location skipped to true to show the UI
    setLocationSkipped(true);
  } finally {
    setLoading(false);
  }
};
  // Main function to request location and fetch data
  const requestLocationAndFetchData = async () => {
    setLoading(true);
    setError(null);
    setLocationSkipped(false);

    try {
      // First check if we already have permission
      const hasPermission = await checkLocationPermission();
      
      if (!hasPermission) {
        // Show in-app location permission prompt
        setShowLocationPrompt(true);
        return;
      }

      // Check if location services are enabled
      const servicesEnabled = await checkLocationServices();
      if (!servicesEnabled) {
        setError('Please enable location services on your device');
        setShowLocationPrompt(true);
        return;
      }

      // We have permission and services are enabled, get location
      await getCurrentLocation();
      
    } catch (error: any) {
      console.log('[Location Setup] error:', error);
      setError(error.message);
      fetchHeadlinesOnly();
    }
  };

  // Get current location and fetch weather data
  const getCurrentLocation = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            console.log('[Location] coords', { latitude, longitude });
            
            const geo = await reverseGeoCodeService.fetchLocations(latitude, longitude);
            console.log('[ReverseGeocode] response', geo);
            const pretty = geo?.results?.[0]?.formatted_address ?? '';
            
            // Fetch weather data
            const weather = await fetchCurrentWeather(latitude, longitude);
            const fiveDay = await fetchForecast(latitude, longitude);
            const headlines = await fetchNews(categories);
            const filtered = filterNewsByWeather(weather.tempC, weather.condition, headlines);

            setTempC(weather.tempC);
            setCondition(weather.condition);
            setForecast(fiveDay);
            setNews(filtered);
            setLocationTitle(pretty);
            setShowLocationPrompt(false);
            setLocationSkipped(false);
            setError(null);
            resolve();
          } catch (error: any) {
            console.log('[Data Fetch] error', error);
            setError(error?.message ?? 'Failed to load weather data');
            // Still try to fetch headlines
            await fetchHeadlinesOnly();
            reject(error);
          } finally {
            setLoading(false);
          }
        },
        (error) => {
          console.log('[Location] error details:', error);
          setLoading(false);
          
          let errorMessage = 'Failed to get your location';
          if (error.code === 1) {
            errorMessage = 'Location permission denied';
            setShowLocationPrompt(true);
          } else if (error.code === 2) {
            errorMessage = 'Location unavailable. Please check your location settings.';
            setShowLocationPrompt(true);
          } else if (error.code === 3) {
            errorMessage = 'Location request timeout';
          }
          
          setError(errorMessage);
          fetchHeadlinesOnly();
          reject(error);
        },
        { 
          enableHighAccuracy: true, 
          timeout: 15000, 
          maximumAge: 10000 
        }
      );
    });
  };

  
 
 const requestLocationPermission = async () => {
  setLoading(true);
  setShowLocationPrompt(false);
  setError(null);
  setLocationSkipped(false);
  refreshNews();
  try {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'This app needs access to your location to show local weather and personalized news',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      
      const permissionGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
      setHasLocationPermission(permissionGranted);
      
      if (permissionGranted) {
        console.log('[Permission] Location permission granted');
        // Now get the location and fetch data
        await getCurrentLocation();
      } else {
        setError('Location permission is required for weather features');
        fetchHeadlinesOnly();
      }
    } else {
      // For iOS, use Geolocation's built-in permission request
      // try {
      //   const result = await Geolocation.requestAuthorization('whenInUse');
      //   setHasLocationPermission(result === 'granted');
        
      //   if (result === 'granted') {
      //     console.log('[Permission] iOS location authorized');
      //     await getCurrentLocation();
      //   } else {
      //     setError('Location permission denied');
      //     fetchHeadlinesOnly();
      //   }
      // } catch (error) {
      //   console.error('iOS location permission error:', error);
      //   setError('Failed to request location permission');
      //   fetchHeadlinesOnly();
      // }
    }
  } catch (err) {
    console.error('Location permission error:', err);
    setError('Failed to request location permission');
    fetchHeadlinesOnly();
  } finally {
    setLoading(false);
  }
};


 
// --- Replace your existing useEffect block with this ---
useEffect(() => {
  const checkLocationPermissionOnMount = async () => {
    try {
      if (Platform.OS === 'android') {
        const hasPermission = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        setHasLocationPermission(hasPermission);
      } else {
        // For iOS, we'll assume we need to request permission
        Geolocation.getCurrentPosition(
          () => setHasLocationPermission(true),
          () => setHasLocationPermission(false)
        );
      }
    } catch (err) {
      console.log('[Initial Permission Check] error:', err);
      setHasLocationPermission(false);
    }
  };

  checkLocationPermissionOnMount();
}, []);


const checkLocationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    try {
      const result = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      setHasLocationPermission(result);
      return result;
    } catch (error) {
      console.log('[Permission Check] error:', error);
      setHasLocationPermission(false);
      return false;
    }
  } else {
    // iOS approach
    return new Promise((resolve) => {
      Geolocation.getCurrentPosition(
        () => {
          setHasLocationPermission(true);
          resolve(true);
        },
        (error) => {
          console.log('[iOS Permission Check] error:', error);
          setHasLocationPermission(false);
          resolve(false);
        },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 10000 }
      );
    });
  }
};


const handleUseWithoutLocation = () => {
    setShowLocationPrompt(false);
    setError(null);
    setLocationSkipped(true);
    fetchHeadlinesOnly();
  };

  // Handle retry location
  const handleRetryLocation = () => {
    setLocationSkipped(false);
    setRetryCount(prev => prev + 1);
  };

  // Use effect to trigger location request on component mount and retry
  useEffect(() => {
    requestLocationAndFetchData();
  }, [retryCount]);

  //   useEffect(() => {
  //     console.log("Refresh news--->")
  //     refreshNews();
  // }, []);
  // Use focus effect to refresh when coming back from settings
  useFocusEffect(
    useCallback(() => {
      // Refresh news when categories change (coming back from settings)
      if (!loading && !showLocationPrompt) {
        refreshNews();
      }
    }, [categories, unit])
  );


  // Refresh news based on current categories
  const refreshNews = async () => {
    try {
      const headlines = await fetchNews(categories);
      setNews(headlines);
    } catch (error: any) {
      console.log('[Refresh News] error:', error);
      // Don't show error for news refresh, keep existing news
    }
  };

  // Add back handler for location prompt
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showLocationPrompt) {
        handleUseWithoutLocation();
        return true;
      }
      return false;
    });

    return () => backHandler.remove();
  }, [showLocationPrompt]);

  // News Item Component
  const renderNewsItem = ({ item }: { item: NewsItem }) => (
    <TouchableOpacity 
      style={styles.newsItem}
      onPress={() => Linking.openURL(item.url)}
      activeOpacity={0.7}
    >
      <View style={styles.newsImageContainer}>
        <Image 
          source={{ uri: item.image }} 
          style={styles.newsImage}
          resizeMode="cover"
        />
      </View>
      
      <View style={styles.newsContent}>
        <Text style={styles.newsTitle} numberOfLines={2}>
          {item.title}
        </Text>
        
        <View style={styles.newsMeta}>
          <Text style={styles.newsSource}>{item.source}</Text>
          <Text style={styles.newsTime}>
            {formatTimeAgo(item.publishedAt)}
          </Text>
        </View>
        
        <Text style={styles.newsDesc} numberOfLines={3}>
          {item.description}
        </Text>
        
        <View style={styles.newsActions}>
          <TouchableOpacity 
            style={styles.readButton}
            onPress={() => Linking.openURL(item.url)}
          >
            <Text style={styles.readButtonText}>Read Full Story</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  // Location Permission Prompt Component
  if (showLocationPrompt) {
    return (
      <View style={styles.locationPromptContainer}>
        <View style={styles.locationPrompt}>
          <Text style={styles.promptIcon}>📍</Text>
          <Text style={styles.promptTitle}>Location Access</Text>
          <Text style={styles.promptMessage}>
            Weather & News needs your location to provide accurate local weather forecasts and personalized news.
          </Text>
          <Text style={styles.promptSubtext}>
            Your location data is only used to fetch weather information and is not stored.
          </Text>
          
          <View style={styles.promptButtons}>
            <TouchableOpacity 
              style={styles.allowButton}
              onPress={requestLocationPermission}
            >
              <Text style={styles.allowButtonText}>Allow Location Access</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.skipButton}
              onPress={handleUseWithoutLocation}
            >
              <Text style={styles.skipButtonText}>Skip for Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  if (loading && !showLocationPrompt) {
    return (
      <View style={styles.center}> 
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 8 }}>Getting your location...</Text>
      </View>
    );
  }

  if (error && !showLocationPrompt && !locationSkipped) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Unable to Get Location</Text>
        <Text style={styles.errorText}>{error}</Text>
        
        <View style={styles.errorButtons}>
          <Button title="Try Again" onPress={handleRetryLocation} />
          <View style={{ height: 8 }} />
          <Button 
            title="Use Without Location" 
            onPress={handleUseWithoutLocation} 
            color="#666" 
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Weather & News</Text>
        <Button title="Settings" onPress={() => navigation.navigate('Settings')} />
      </View>
      
      {/* Weather Section - Only show if location is available */}
      {locationSkipped ? (
        <View style={styles.noLocationContainer}>
          <Text style={styles.noLocationIcon}>🌤️</Text>
          <Text style={styles.noLocationTitle}>Weather Unavailable</Text>
          <Text style={styles.noLocationText}>
            Enable location access to see local weather and forecasts
          </Text>
          <TouchableOpacity 
            style={styles.enableLocationButton}
            onPress={handleRetryLocation}
          >
            <Text style={styles.enableLocationButtonText}>Enable Location</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {!!locationTitle && (
            <View style={styles.locationContainer}>
              <Text style={styles.locationIcon}>📍</Text>
              <Text style={styles.location}>{locationTitle}</Text>
            </View>
          )}
          
          <Text style={styles.current}>{displayTemp(tempC)} • {condition}</Text>
          
          <Text style={styles.section}>5-day forecast</Text>
          {forecast.length > 0 ? (
            <FlatList
              horizontal
              data={forecast}
              keyExtractor={(item) => item.date}
              renderItem={({ item }) => (
                <View style={styles.forecastItem}>
                  <Text style={styles.forecastDate}>{item.date}</Text>
                  <Text style={styles.forecastTemp}>{displayTemp(item.tempC)}</Text>
                  <Text style={styles.forecastCondition}>{item.condition}</Text>
                </View>
              )}
              showsHorizontalScrollIndicator={false}
              style={styles.forecastList}
              contentContainerStyle={styles.forecastContentContainer}
            />
          ) : (
            <View style={styles.noForecastContainer}>
              <Text style={styles.noForecastText}>No forecast data available</Text>
            </View>
          )}
        </>
      )}
      
      {/* News Section - Always show */}
      <View style={styles.newsHeader}>
        <Text style={styles.section}>Latest News</Text>
        <Text style={styles.newsCount}>{news.length} stories</Text>
      </View>
      
      {news.length > 0 ? (
        <FlatList
          data={news}
          keyExtractor={(item, idx) => `${idx}-${item.url}-${item.publishedAt}`}
          renderItem={renderNewsItem}
          showsVerticalScrollIndicator={true}
          style={styles.newsList}
          contentContainerStyle={styles.newsContentContainer}
        />
      ) : (
        <View style={styles.noNewsContainer}>
          <Text style={styles.noNewsText}>No news articles found</Text>
          <Button title="Retry" onPress={refreshNews} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f5f5f5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 20, fontWeight: '600' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  current: { fontSize: 16, marginVertical: 8, textAlign: 'center', fontWeight: '600' },
  locationContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center',
    marginBottom: 8 
  },
  locationIcon: { marginRight: 4 },
  location: { fontSize: 14, color: '#666', textAlign: 'center' },
  section: { marginTop: 12, marginBottom: 6, fontWeight: '600', fontSize: 18, color: '#333' },
  
  // No Location Styles
  noLocationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginVertical: 12,
  },
  noLocationIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  noLocationTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    color: '#333',
  },
  noLocationText: {
    fontSize: 14,
    textAlign: 'center',
    color: '#666',
    marginBottom: 16,
  },
  enableLocationButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  enableLocationButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  
  // Forecast Styles
  forecastList: { marginBottom: 12, flexGrow: 0 },
  forecastContentContainer: { paddingHorizontal: 8 },
  forecastItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    marginHorizontal: 4,
    minWidth: 80,
  },
  forecastDate: { fontSize: 12, fontWeight: '600', marginBottom: 4, textAlign: 'center' },
  forecastTemp: { fontSize: 14, fontWeight: '700', marginBottom: 2, textAlign: 'center' },
  forecastCondition: { fontSize: 10, color: '#666', textAlign: 'center' },
  noForecastContainer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 12,
  },
  noForecastText: {
    color: '#666',
    fontSize: 14,
  },
  
  // News Styles
  newsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  newsCount: { fontSize: 12, color: '#666', fontWeight: '500' },
  newsList: { flex: 1 },
  newsContentContainer: { paddingBottom: 20 },
  newsItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  newsImageContainer: { height: 160, width: '100%' },
  newsImage: { width: '100%', height: '100%' },
  newsContent: { padding: 16 },
  newsTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 8, lineHeight: 20 },
  newsMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  newsSource: { fontSize: 12, fontWeight: '600', color: '#007AFF', textTransform: 'uppercase' },
  newsTime: { fontSize: 12, color: '#666' },
  newsDesc: { fontSize: 14, color: '#555', lineHeight: 18, marginBottom: 12 },
  newsActions: { flexDirection: 'row', justifyContent: 'space-between' },
  readButton: { backgroundColor: '#007AFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6, flex: 1 },
  readButtonText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
  noNewsContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noNewsText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
  },
  
  // Error Styles
  errorTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  errorText: { textAlign: 'center', marginHorizontal: 16, marginBottom: 20, lineHeight: 20 },
  errorButtons: { width: '100%', maxWidth: 200 },
  
  // Location Prompt Styles
  locationPromptContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  locationPrompt: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  promptIcon: { fontSize: 48, marginBottom: 16 },
  promptTitle: { fontSize: 22, fontWeight: '700', marginBottom: 12, textAlign: 'center', color: '#333' },
  promptMessage: { fontSize: 16, textAlign: 'center', marginBottom: 12, lineHeight: 22, color: '#555' },
  promptSubtext: { fontSize: 14, textAlign: 'center', marginBottom: 24, lineHeight: 18, color: '#777', fontStyle: 'italic' },
  promptButtons: { width: '100%' },
  allowButton: { backgroundColor: '#007AFF', paddingVertical: 14, borderRadius: 10, marginBottom: 12 },
  allowButtonText: { color: 'white', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  skipButton: { paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  skipButtonText: { color: '#666', fontSize: 16, fontWeight: '500', textAlign: 'center' },
});