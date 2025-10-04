import axios from 'axios';
import { GOOGLE_MAPS_API_KEY } from '@env';

const reverseGeoCodeService: {
  fetchLocations: (latitude: number, longitude: number) => Promise<any | null>;
} = {
  async fetchLocations(latitude: number, longitude: number) {
    try {
      // console.log('All env vars:', { GOOGLE_MAPS_API_KEY, OPEN_WEATHER_API_KEY, GNEWS_API_KEY });
      // console.log('GOOGLE_MAPS_API_KEY type:', typeof GOOGLE_MAPS_API_KEY);
      // console.log('GOOGLE_MAPS_API_KEY value:', GOOGLE_MAPS_API_KEY);
      
      const apiUrl = `https://maps.googleapis.com/maps/api/geocode/json`;
      const { data } = await axios.get(apiUrl, {
        params: {
          latlng: `${latitude},${longitude}`,
          key: GOOGLE_MAPS_API_KEY,
        },
        timeout: 10000,
      });
      console.log('GOOGLE_MAPS_API_KEY--->', GOOGLE_MAPS_API_KEY);
      return data;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return null;
    }
  },
};

export default reverseGeoCodeService;


