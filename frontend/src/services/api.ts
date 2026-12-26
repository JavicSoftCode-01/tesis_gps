import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

let memoryCsrfToken: string | null = null;

export const setGlobalCsrfToken = (token: string | null) => {
  memoryCsrfToken = token;
};

export const getGlobalCsrfToken = (): string | null => {
  return memoryCsrfToken;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatic Anti-CSRF Token attachment for mutation requests (POST, PUT, DELETE, PATCH)
apiClient.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase();
  if (method && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    if (memoryCsrfToken) {
      config.headers['X-CSRF-Token'] = memoryCsrfToken;
    }
  }
  return config;
});

export interface Operator {
  id: string;
  email: string;
  full_name: string;
  role: 'ADMIN' | 'OPERATOR';
  is_active: boolean;
}

export interface Client {
  id: string;
  national_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  is_active?: boolean;
  created_at?: string;
  rentals?: Rental[];
}

export interface Vehicle {
  id: string;
  license_plate: string;
  brand: string;
  model: string;
  year?: number;
  fuel_type?: string;
  status: 'AVAILABLE' | 'RENTED' | 'MAINTENANCE';
  is_active?: boolean;
  created_at?: string;
}

export interface Rental {
  id: string;
  client_id: string;
  vehicle_id: string;
  start_time: string;
  end_time?: string | null;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  risk_cluster?: number | null;
  risk_level?: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  risk_score?: number | null;
  client?: Client;
  vehicle?: Vehicle;
  trips?: Array<{
    id: string;
    telemetries: Array<{
      latitude: number;
      longitude: number;
    }>;
  }>;
}

export interface ServicesStatus {
  websocket: boolean;
  kmeans_ai: boolean;
  database: boolean;
}

// Authentication APIs
export const loginApi = async (credentials: { email: string; password: string }) => {
  const { data } = await apiClient.post<{
    message: string;
    operator: Operator;
    csrfToken: string;
  }>('/auth/login', credentials);
  if (data.csrfToken) {
    setGlobalCsrfToken(data.csrfToken);
  }
  return data;
};

export const logoutApi = async () => {
  const { data } = await apiClient.post('/auth/logout');
  setGlobalCsrfToken(null);
  return data;
};

export const fetchCurrentUserApi = async () => {
  const { data } = await apiClient.get<{
    operator: Operator;
    csrfToken: string;
  }>('/auth/me');
  if (data.csrfToken) {
    setGlobalCsrfToken(data.csrfToken);
  }
  return data;
};

// System Health
export const fetchServicesStatusApi = async (): Promise<ServicesStatus> => {
  const { data } = await apiClient.get<{ success: boolean; services: ServicesStatus }>(
    `/system/services-status?_t=${Date.now()}`
  );
  return data.services;
};

// Vehicles APIs
export const fetchVehiclesApi = async (): Promise<Vehicle[]> => {
  const { data } = await apiClient.get<{ success: boolean; data: Vehicle[] }>('/vehicles');
  return data.data;
};

export const createVehicleApi = async (vehicleData: {
  license_plate: string;
  brand: string;
  model: string;
  year?: number;
  fuel_type?: string;
  status?: string;
}): Promise<Vehicle> => {
  const { data } = await apiClient.post<{ success: boolean; data: Vehicle }>('/vehicles', vehicleData);
  return data.data;
};

export const updateVehicleApi = async (
  id: string,
  vehicleData: Partial<Vehicle>
): Promise<Vehicle> => {
  const { data } = await apiClient.put<{ success: boolean; data: Vehicle }>(`/vehicles/${id}`, vehicleData);
  return data.data;
};

export const deleteVehicleApi = async (id: string): Promise<{ success: boolean; message: string }> => {
  const { data } = await apiClient.delete<{ success: boolean; message: string }>(`/vehicles/${id}`);
  return data;
};

// Clients APIs
export const fetchClientsApi = async (): Promise<Client[]> => {
  const { data } = await apiClient.get<{ success: boolean; data: Client[] }>('/clients');
  return data.data;
};

export const createClientApi = async (clientData: {
  national_id: string;
  first_name: string;
  last_name: string;
  phone: string;
}): Promise<Client> => {
  const { data } = await apiClient.post<{ success: boolean; data: Client }>('/clients', clientData);
  return data.data;
};

export const updateClientApi = async (
  id: string,
  clientData: { first_name?: string; last_name?: string; phone?: string; is_active?: boolean }
): Promise<Client> => {
  const { data } = await apiClient.put<{ success: boolean; data: Client }>(`/clients/${id}`, clientData);
  return data.data;
};

export const deleteClientApi = async (id: string): Promise<{ success: boolean; message: string }> => {
  const { data } = await apiClient.delete<{ success: boolean; message: string }>(`/clients/${id}`);
  return data;
};

// Rentals APIs
export const fetchActiveRentalsApi = async (): Promise<Rental[]> => {
  const { data } = await apiClient.get<{ success: boolean; data: Rental[] }>('/rentals/active');
  return data.data;
};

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
