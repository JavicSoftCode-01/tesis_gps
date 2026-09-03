import axios from 'axios';
import { getOrFetchCsrfToken } from '../security/payloadCrypto';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatic Anti-CSRF Token attachment for all mutation requests (POST, PUT, DELETE)
apiClient.interceptors.request.use(async (config) => {
  const method = config.method?.toUpperCase();
  if (method && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    const csrfToken = await getOrFetchCsrfToken();
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

export interface Client {
  id: string;
  national_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  created_at?: string;
}

export interface Vehicle {
  id: string;
  license_plate: string;
  brand: string;
  model: string;
  status: 'AVAILABLE' | 'RENTED' | 'MAINTENANCE';
}

export interface Rental {
  id: string;
  client_id: string;
  vehicle_id: string;
  start_time: string;
  end_time?: string | null;
  status: 'ACTIVE' | 'COMPLETED';
  risk_score?: number | null;
  client?: Client;
  vehicle?: Vehicle;
}

export const startRentalApi = async (clientId: string, vehicleId: string): Promise<Rental> => {
  const { data } = await apiClient.post<{ success: boolean; data: Rental }>('/rentals', {
    client_id: clientId,
    vehicle_id: vehicleId,
  });
  return data.data;
};

export const completeRentalApi = async (rentalId: string) => {
  const { data } = await apiClient.post(`/rentals/${rentalId}/complete`);
  return data.data;
};

export const fetchClientAuditApi = async (nationalId: string) => {
  const { data } = await apiClient.get(`/clients/audit/${nationalId}`);
  return data.data;
};

export const createClientApi = async (clientData: {
  national_id: string;
  first_name: string;
  last_name: string;
  phone: string;
}) => {
  const { data } = await apiClient.post('/clients', clientData);
  return data.data;
};
