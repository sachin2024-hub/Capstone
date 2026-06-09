import api from './api';

export interface SOSData {
  incident_type?: string;
  incident_description?: string;
  latitude?: number;
  longitude?: number;
  location_address?: string;
  purok?: string;
  barangay?: string;
  city?: string;
}

export const sendSOS = async (data: SOSData) => {
  const response = await api.post('/incidents/sos', data);
  return response.data;
};

export const getMyIncidents = async () => {
  const response = await api.get('/incidents/my-incidents');
  return response.data;
};
