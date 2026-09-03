import React, { useState, useEffect } from 'react';
import {
  Car,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { Rental, startRentalApi } from '../../services/api';
import BaseModal from '../common/BaseModal';
import SearchableSelect, { SearchableSelectOption } from '../common/SearchableSelect';

export interface DriverOption {
  id: string;
  national_id: string;
  full_name: string;
  phone?: string;
  is_sanctioned?: boolean;
  risk_level?: 'Bajo' | 'Medio' | 'Alto' | 'Sin Historial';
  high_risk_count?: number;
  medium_risk_count?: number;
  has_active_rental?: boolean;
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

export type DriverSuspensionStatusType =
  | 'APPROVED'
  | 'WARNING_MEDIUM'
  | 'SUSPENDED_HIGH'
  | 'SUSPENDED_MEDIUM'
  | 'IN_TRANSIT';

export interface DriverSuspensionResult {
  isSuspended: boolean;
  statusType: DriverSuspensionStatusType;
  badgeLabel: string;
  reason: string;
}

export const getDriverSuspensionStatus = (driver: DriverOption): DriverSuspensionResult => {
  if (driver.has_active_rental) {
    return {
      isSuspended: true,
      statusType: 'IN_TRANSIT',
      badgeLabel: 'En Ruta',
      reason:
        'El conductor ya tiene un vehículo asignado en circulación activa. Debe finalizar su contrato actual antes de aperturar uno nuevo.',
    };
  }

  const highRisk = driver.high_risk_count ?? (driver.risk_level === 'Alto' ? 1 : 0);
  const mediumRisk = driver.medium_risk_count ?? (driver.risk_level === 'Medio' ? 2 : 0);

  if (highRisk >= 1) {
    return {
      isSuspended: true,
      statusType: 'SUSPENDED_HIGH',
      badgeLabel: 'DADO DE BAJA (1x Riesgo Alto)',
      reason:
        'El conductor ha sido evaluado con Riesgo Alto (1x). Por políticas de seguridad, su cuenta está suspendida permanentemente para nuevos alquileres.',
    };
  }

  if (mediumRisk >= 2) {
    return {
      isSuspended: true,
      statusType: 'SUSPENDED_MEDIUM',
      badgeLabel: 'DADO DE BAJA (2x Riesgo Medio)',
      reason:
        'El conductor ha acumulado 2 evaluaciones de Riesgo Medio en su historial. Por reincidencia de riesgo, no es elegible para abrir un tercer alquiler.',
    };
  }

  if (mediumRisk === 1) {
    return {
      isSuspended: false,
      statusType: 'WARNING_MEDIUM',
      badgeLabel: 'Advertencia (1/2 Riesgo Medio)',
      reason:
        'El conductor registra 1 contrato con evaluación de Riesgo Medio. Puede alquilar bajo observación preventiva (si acumula una segunda evaluación media, será suspendido).',
    };
  }

  if (driver.is_sanctioned) {
    return {
      isSuspended: true,
      statusType: 'SUSPENDED_HIGH',
      badgeLabel: 'DADO DE BAJA (Sancionado)',
      reason: 'El cliente se encuentra administrativamente sancionado en el sistema.',
    };
  }

  if (driver.risk_level === 'Sin Historial') {
    return {
      isSuspended: false,
      statusType: 'APPROVED',
      badgeLabel: 'Sin Historial Previo',
      reason: 'Conductor nuevo registrado en el sistema. Habilitado para apertura de alquiler.',
    };
  }

  return {
    isSuspended: false,
    statusType: 'APPROVED',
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

  const selectedDriver = drivers.find((d) => d.id === selectedDriverId);
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const availableVehicles = vehicles.filter((v) => v.status === 'AVAILABLE');
  const suspensionInfo = selectedDriver ? getDriverSuspensionStatus(selectedDriver) : null;
  const isDriverBlocked = suspensionInfo?.isSuspended || false;

  const renderStatusBadge = (status: DriverSuspensionResult) => {
    switch (status.statusType) {
      case 'IN_TRANSIT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.85rem] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap shadow-2xs">
            <Car className="w-3.5 h-3.5 stroke-[2.2] text-blue-600" />
            <span>En Ruta</span>
          </span>
        );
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
            <AlertTriangle className="w-4 h-4 stroke-[2.2]" />
            <span>{status.badgeLabel}</span>
          </span>
        );
      case 'APPROVED': {
        const isNew = status.badgeLabel.includes('Sin Historial');
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.85rem] font-bold border whitespace-nowrap ${
              isNew
                ? 'bg-slate-100 text-slate-700 border-slate-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {isNew ? (
              <ShieldCheck className="w-4 h-4 stroke-[2.2] text-slate-500" />
            ) : (
              <ShieldCheck className="w-4 h-4 stroke-[2.2] text-emerald-600" />
            )}
            <span>{status.badgeLabel}</span>
          </span>
        );
      }
    }
  };

  // Strictly filter eligible drivers:
  // 1. High Risk / Banned drivers are hidden
  // 2. Drivers WITHOUT active rentals appear FIRST (1. Sin Historial -> 2. Fiable -> 3. Riesgo Medio)
  // 3. Drivers currently IN ROUTE (has_active_rental) appear AT THE VERY END (al último)
  const eligibleDrivers = [...drivers]
    .filter((d) => {
      const highRisk = d.high_risk_count ?? (d.risk_level === 'Alto' ? 1 : 0);
      const mediumRisk = d.medium_risk_count ?? (d.risk_level === 'Medio' ? 2 : 0);
      const isBanned = d.is_sanctioned || highRisk >= 1 || mediumRisk >= 2 || d.risk_level === 'Alto';
      return !isBanned;
    })
    .sort((a, b) => {
      // Drivers currently in transit go to the VERY END (al último)
      if (a.has_active_rental && !b.has_active_rental) return 1;
      if (!a.has_active_rental && b.has_active_rental) return -1;

      // Between drivers with same route status:
      // 1. Sin Historial -> 2. Fiable (Bajo) -> 3. Riesgo Medio
      const rankMap: Record<string, number> = { 'Sin Historial': 1, Bajo: 2, Medio: 3 };
      const rankA = rankMap[a.risk_level || 'Sin Historial'] || 2;
      const rankB = rankMap[b.risk_level || 'Sin Historial'] || 2;
      return rankA - rankB;
    });

  // Reset selection on modal open (Always start blank with placeholders, no auto-preselection)
  useEffect(() => {
    if (isOpen) {
      setSelectedDriverId('');
      setSelectedVehicleId('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const driverOptions: SearchableSelectOption[] = eligibleDrivers.map((d) => {
    const status = getDriverSuspensionStatus(d);
    return {
      value: d.id,
      label: `${d.full_name} (${d.national_id})`,
      badge: renderStatusBadge(status),
      disabled: d.has_active_rental,
      keywords: [d.full_name, d.national_id, status.badgeLabel, d.has_active_rental ? 'en ruta' : 'disponible'],
    };
  });

  const vehicleOptions: SearchableSelectOption[] = availableVehicles.map((v) => ({
    value: v.id,
    label: `${v.brand} ${v.model} (${v.license_plate})`,
    badge: (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.85rem] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <Car className="w-3.5 h-3.5" /> Disponible
      </span>
    ),
    keywords: [v.brand, v.model, v.license_plate],
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriverId || !selectedVehicleId) {
      setError('Por favor selecciona tanto el conductor como el vehículo.');
      return;
    }

    if (isDriverBlocked && suspensionInfo) {
      setError(`No se puede aperturar el alquiler: ${suspensionInfo.reason}`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const realRental = await startRentalApi(selectedDriverId, selectedVehicleId);
      onRentalStarted(realRental);
      onClose();
    } catch {
      const simulatedRental: Rental = {
        id: `rnt-${Date.now().toString().slice(-4)}`,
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
              phone: selectedDriver.phone || '',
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
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Aperturar Nuevo Alquiler"
      subtitle="Verificación de elegibilidad por IA y asignación de flota"
      maxWidth="xl"
      icon={<ShieldCheck className="w-5.5 h-5.5 stroke-[2.2] text-blue-600" />}
    >
      <div className="space-y-5">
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
              onChange={(val) => {
                setSelectedDriverId(val);
                setError(null);
              }}
              placeholder="-- Seleccionar Conductor --"
              searchPlaceholder="Escribe cédula o nombre..."
            />

            {/* In Transit Info Box */}
            {selectedDriver && suspensionInfo && suspensionInfo.statusType === 'IN_TRANSIT' && (
              <div className="mt-2.5 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 space-y-1 text-[0.85rem]">
                <div className="flex items-center gap-2 font-bold text-blue-700">
                  <Car className="w-5 h-5 flex-shrink-0 text-blue-600" />
                  <span>CONDUCTOR EN RUTA ACTIVA — VEHÍCULO ASIGNADO</span>
                </div>
                <p className="text-blue-800 font-medium leading-relaxed">
                  {suspensionInfo.reason}
                </p>
              </div>
            )}

            {/* Ineligibility Warning Box (Banned / Sancionado) */}
            {selectedDriver && suspensionInfo && suspensionInfo.isSuspended && suspensionInfo.statusType !== 'IN_TRANSIT' && (
              <div className="mt-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 space-y-1 text-[0.85rem]">
                <div className="flex items-center gap-2 font-bold text-red-700">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                  <span>ALQUILER BLOQUEADO — ACCESO DENEGADO</span>
                </div>
                <p className="text-red-800/90 font-medium leading-relaxed">
                  {suspensionInfo.reason}
                </p>
              </div>
            )}

            {/* Observation Warning Box */}
            {selectedDriver && suspensionInfo && suspensionInfo.statusType === 'WARNING_MEDIUM' && (
              <div className="mt-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1 text-[0.85rem]">
                <div className="flex items-center gap-2 font-bold text-amber-800">
                  <AlertTriangle className="w-4.5 h-4.5 flex-shrink-0 text-amber-600" />
                  <span>Conductor con Historial en Observación (1/2 Riesgo Medio)</span>
                </div>
                <p className="text-amber-800 font-medium">{suspensionInfo.reason}</p>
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
              onChange={(val) => {
                setSelectedVehicleId(val);
                setError(null);
              }}
              placeholder={
                availableVehicles.length === 0
                  ? 'No hay vehículos disponibles en este momento'
                  : '-- Seleccionar Vehículo --'
              }
              searchPlaceholder="Escribe placa, marca o modelo..."
              disabled={availableVehicles.length === 0}
            />

            {availableVehicles.length === 0 && (
              <p className="text-xs text-amber-700 font-medium pt-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Toda la flota se encuentra actualmente en ruta activa o en mantenimiento.
              </p>
            )}
          </div>

          {/* Modal Actions */}
          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[0.9rem] rounded-xl transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !selectedDriverId || !selectedVehicleId || isDriverBlocked || availableVehicles.length === 0}
              className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-[0.9rem] rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : !selectedDriverId || !selectedVehicleId ? (
                <>
                  <span>Iniciar Ruta</span>
                  <ArrowRight className="w-4.5 h-4.5" />
                </>
              ) : suspensionInfo?.statusType === 'IN_TRANSIT' ? (
                <>
                  <Car className="w-4.5 h-4.5" />
                  <span>Conductor en Ruta</span>
                </>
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
    </BaseModal>
  );
};

export default NewRentalModal;
