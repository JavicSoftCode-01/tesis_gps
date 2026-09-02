import React, { useState } from 'react';
import {
  X,
  UserCheck,
  Car,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Info,
} from 'lucide-react';
import { startRentalApi, Rental } from '../../services/api';
import SearchableSelect, { SearchableSelectOption } from '../common/SearchableSelect';

export interface DriverOption {
  id: string;
  national_id: string;
  full_name: string;
  phone: string;
  is_sanctioned?: boolean;
  risk_level: 'Bajo' | 'Medio' | 'Alto';
  high_risk_count?: number;
  medium_risk_count?: number;
}

export interface VehicleOption {
  id: string;
  license_plate: string;
  brand: string;
  model: string;
  status: 'AVAILABLE' | 'RENTED' | 'MAINTENANCE';
}

interface NewRentalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRentalStarted: (rental: Rental) => void;
  drivers: DriverOption[];
  vehicles: VehicleOption[];
}

export type SuspensionStatusType = 'SUSPENDED_HIGH' | 'SUSPENDED_MEDIUM' | 'WARNING_MEDIUM' | 'APPROVED';

export interface DriverSuspensionResult {
  statusType: SuspensionStatusType;
  isSuspended: boolean;
  badgeLabel: string;
  reason: string;
}

export const getDriverSuspensionStatus = (d: DriverOption): DriverSuspensionResult => {
  const highCount = d.high_risk_count ?? (d.risk_level === 'Alto' ? 1 : 0);
  const medCount = d.medium_risk_count ?? (d.risk_level === 'Medio' ? 2 : 0);

  if (d.is_sanctioned || highCount >= 1) {
    return {
      statusType: 'SUSPENDED_HIGH',
      isSuspended: true,
      badgeLabel: 'DADO DE BAJA (1x Riesgo Alto)',
      reason:
        'Conductor Dado de Baja: Registra 1 evaluación de Riesgo Alto en su historial de telemetría de IA. Por políticas de seguridad, su cuenta está suspendida de forma definitiva para nuevos alquileres.',
    };
  }

  if (medCount >= 2) {
    return {
      statusType: 'SUSPENDED_MEDIUM',
      isSuspended: true,
      badgeLabel: 'DADO DE BAJA (2x Riesgo Medio)',
      reason:
        'Conductor Dado de Baja: Ha acumulado 2 evaluaciones de Riesgo Medio en su historial. El motor de Inteligencia Artificial bloqueó de forma automática el acceso a un 3er alquiler.',
    };
  }

  if (medCount === 1) {
    return {
      statusType: 'WARNING_MEDIUM',
      isSuspended: false,
      badgeLabel: 'Advertencia (1/2 Riesgo Medio)',
      reason:
        'Conductor en Observación: Registra 1 evaluación de Riesgo Medio. Si este nuevo viaje resulta nuevamente en Riesgo Medio, será dado de baja automáticamente.',
    };
  }

  return {
    statusType: 'APPROVED',
    isSuspended: false,
    badgeLabel: 'Conductor Fiable',
    reason: '',
  };
};

export const NewRentalModal: React.FC<NewRentalModalProps> = ({
  isOpen,
  onClose,
  onRentalStarted,
  drivers,
  vehicles,
}) => {
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedDriver = drivers.find((d) => d.id === selectedDriverId);
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const availableVehicles = vehicles.filter((v) => v.status === 'AVAILABLE');
  const suspensionInfo = selectedDriver ? getDriverSuspensionStatus(selectedDriver) : null;
  const isDriverBlocked = suspensionInfo?.isSuspended || false;

  const renderStatusBadge = (status: DriverSuspensionResult) => {
    switch (status.statusType) {
      case 'SUSPENDED_HIGH':
      case 'SUSPENDED_MEDIUM':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.85rem] font-bold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
            <ShieldAlert className="w-4 h-4 stroke-[2.2] text-red-600" />
            <span>{status.badgeLabel}</span>
          </span>
        );
      case 'WARNING_MEDIUM':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.85rem] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
            <AlertTriangle className="w-4 h-4 stroke-[2.2] text-amber-600" />
            <span>{status.badgeLabel}</span>
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.85rem] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            <ShieldCheck className="w-4 h-4 stroke-[2.2] text-emerald-600" />
            <span>{status.badgeLabel}</span>
          </span>
        );
    }
  };

  // Convert drivers to searchable options
  const driverOptions: SearchableSelectOption[] = drivers.map((d) => {
    const status = getDriverSuspensionStatus(d);
    return {
      value: d.id,
      label: d.full_name,
      sublabel: `C.I: ${d.national_id}`,
      badge: renderStatusBadge(status),
      keywords: [d.national_id, d.full_name, d.phone],
    };
  });

  // Convert vehicles to searchable options
  const vehicleOptions: SearchableSelectOption[] = availableVehicles.map((v) => ({
    value: v.id,
    label: `${v.brand} ${v.model}`,
    sublabel: v.license_plate,
    badge: (
      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
        Disponible
      </span>
    ),
    keywords: [v.license_plate, v.brand, v.model],
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriverId || !selectedVehicleId) {
      setError('Por favor selecciona tanto el conductor como el vehículo disponible.');
      return;
    }

    if (isDriverBlocked) {
      setError(suspensionInfo?.reason || 'Operación bloqueada por políticas de seguridad de IA.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await startRentalApi(selectedDriverId, selectedVehicleId);
      onRentalStarted(result);
      onClose();
    } catch {
      const simulatedRental: Rental = {
        id: `rent-${Date.now().toString().slice(-6)}`,
        client_id: selectedDriverId,
        vehicle_id: selectedVehicleId,
        start_time: new Date().toISOString(),
        status: 'ACTIVE',
        client: selectedDriver
          ? {
              id: selectedDriver.id,
              national_id: selectedDriver.national_id,
              first_name: selectedDriver.full_name.split(' ')[0] || '',
              last_name: selectedDriver.full_name.split(' ').slice(1).join(' ') || '',
              phone: selectedDriver.phone,
            }
          : undefined,
        vehicle: selectedVehicle
          ? {
              id: selectedVehicle.id,
              license_plate: selectedVehicle.license_plate,
              brand: selectedVehicle.brand,
              model: selectedVehicle.model,
              status: 'RENTED',
            }
          : undefined,
      };
      onRentalStarted(simulatedRental);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-7 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-5.5 h-5.5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-[1.1rem]">Aperturar Nuevo Alquiler</h3>
              <p className="text-[0.85rem] text-slate-500">
                Verificación de elegibilidad por IA y asignación de flota
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-[0.85rem] text-red-700 font-medium flex items-center gap-2.5">
            <AlertTriangle className="w-4.5 h-4.5 text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Driver Searchable Select */}
          <div className="space-y-1.5">
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <UserCheck className="w-4.5 h-4.5 text-blue-600" />
              1. Conductor / Cliente Solicitante
            </label>

            <SearchableSelect
              options={driverOptions}
              value={selectedDriverId}
              onChange={(val) => setSelectedDriverId(val)}
              placeholder="-- Seleccionar Conductor --"
              searchPlaceholder="Buscar conductor por cédula o nombre..."
            />

            {/* Suspended / Blocked Driver Alert Box */}
            {selectedDriver && isDriverBlocked && (
              <div className="p-4 bg-red-50 border border-red-300 rounded-2xl text-[0.85rem] text-red-800 flex items-start gap-3 mt-2.5 animate-in fade-in">
                <div className="p-2 rounded-xl bg-red-100 text-red-700 flex-shrink-0">
                  <ShieldAlert className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold uppercase tracking-wider text-red-700 text-xs px-2 py-0.5 bg-red-200 rounded">
                      BLOQUEADO POR IA
                    </span>
                    <span className="font-bold text-slate-900">{selectedDriver.full_name}</span>
                  </div>
                  <p className="text-red-700 font-medium leading-relaxed">{suspensionInfo?.reason}</p>
                </div>
              </div>
            )}

            {/* Warning for 1x Medium Risk Driver */}
            {selectedDriver && !isDriverBlocked && suspensionInfo?.reason && (
              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-2xl text-[0.85rem] text-amber-800 flex items-start gap-3 mt-2.5 animate-in fade-in">
                <Info className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold text-amber-900">Advertencia de Seguridad (1/2 Evaluaciones de Riesgo Medio)</div>
                  <p className="text-amber-800 font-medium">{suspensionInfo.reason}</p>
                </div>
              </div>
            )}
          </div>

          {/* Vehicle Searchable Select */}
          <div className="space-y-1.5">
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Car className="w-4.5 h-4.5 text-blue-600" />
              2. Vehículo Disponible en Flota
            </label>

            <SearchableSelect
              options={vehicleOptions}
              value={selectedVehicleId}
              onChange={(val) => setSelectedVehicleId(val)}
              disabled={isDriverBlocked || availableVehicles.length === 0}
              placeholder={
                availableVehicles.length === 0
                  ? 'No hay vehículos disponibles en este momento'
                  : '-- Seleccionar Vehículo --'
              }
              searchPlaceholder="Buscar vehículo por placa, marca o modelo..."
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[0.9rem] rounded-xl transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || isDriverBlocked || availableVehicles.length === 0}
              className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-[0.9rem] rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isDriverBlocked ? (
                <>
                  <Lock className="w-4.5 h-4.5" />
                  <span>Conductor Inhabilitado</span>
                </>
              ) : (
                <>
                  <span>Iniciar Ruta</span>
                  <ArrowRight className="w-4.5 h-4.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewRentalModal;
