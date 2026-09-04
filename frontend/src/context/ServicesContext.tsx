/**
 * Services Status Context (Reactive Heartbeat & System Health)
 * 
 * @author Engineering Team
 * @description Centralized, reactive state for real-time monitoring of all 3 system services:
 *  1. Relational Database (Prisma/SQLite)
 *  2. Telemetry WebSocket Gateway (Port 4000)
 *  3. K-Means Driver Risk Microservice (Port 8000)
 * Ensures Sidebar and Dashboard update instantaneously in real time without page reloads.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { fetchServicesStatusApi } from '../services/api';

interface ServicesState {
  wsOnline: boolean;
  aiOnline: boolean;
  dbOnline: boolean;
  isChecking: boolean;
  lastChecked: Date | null;
  refreshServices: () => Promise<void>;
}

const ServicesContext = createContext<ServicesState | undefined>(undefined);

export const ServicesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wsOnline, setWsOnline] = useState<boolean>(true);
  const [aiOnline, setAiOnline] = useState<boolean>(false);
  const [dbOnline, setDbOnline] = useState<boolean>(true);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const checkServices = useCallback(async () => {
    try {
      setIsChecking(true);
      const status = await fetchServicesStatusApi();
      setWsOnline(status.websocket);
      setAiOnline(status.kmeans_ai);
      setDbOnline(status.database);
      setLastChecked(new Date());
    } catch {
      setWsOnline(false);
      setAiOnline(false);
      setDbOnline(false);
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    // 1. Instant WebSocket event monitoring via socket.io client
    const socket = io('http://localhost:4000', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      setWsOnline(true);
    });

    socket.on('disconnect', () => {
      setWsOnline(false);
      setAiOnline(false);
    });

    // Real-time reactive WebSocket status broadcast from backend
    socket.on('services_status_update', (status: { websocket: boolean; kmeans_ai: boolean; database: boolean }) => {
      setWsOnline(status.websocket);
      setAiOnline(status.kmeans_ai);
      setDbOnline(status.database);
      setLastChecked(new Date());
    });

    // 2. Initial health check
    checkServices();

    // 3. Heartbeat polling every 2.0 seconds as fallback
    const timer = setInterval(checkServices, 2000);

    return () => {
      socket.disconnect();
      clearInterval(timer);
    };
  }, [checkServices]);

  return (
    <ServicesContext.Provider
      value={{
        wsOnline,
        aiOnline,
        dbOnline,
        isChecking,
        lastChecked,
        refreshServices: checkServices,
      }}
    >
      {children}
    </ServicesContext.Provider>
  );
};

export const useServices = (): ServicesState => {
  const context = useContext(ServicesContext);
  if (!context) {
    throw new Error('useServices must be used within a ServicesProvider');
  }
  return context;
};
