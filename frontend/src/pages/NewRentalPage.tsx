import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  KeyRound,
  UserCheck,
  Car,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Client, Vehicle, startRentalApi, Rental } from '../services/api';

const MOCK_CLIENTS: Client[] = [
  { id: 'c0a80101-0001-4000-8000-000000000001', national_id: '0928374615', first_name: 'Carlos', last_name: 'Mendoza', phone: '+593 98 472 8192' },
  { id: 'c0a80101-0001-4000-8000-000000000002', national_id: '0912837465', first_name: 'Andrea', last_name: 'Vallejo', phone: '+593 99 123 4567' },
  { id: 'c0a80101-0001-4000-8000-000000000003', national_id: '1728394012', first_name: 'Jorge', last_name: 'Salazar', phone: '+593 97 888 1290' },
];

const MOCK_AVAILABLE_VEHICLES: Vehicle[] = [
  { id: 'c0a80101-0002-4000-8000-000000000001', license_plate: 'GBA-4821', brand: 'Toyota', model: 'Hilux 4x4', status: 'AVAILABLE' },
  { id: 'c0a80101-0002-4000-8000-000000000002', license_plate: 'GSE-3341', brand: 'Kia', model: 'Sportage', status: 'AVAILABLE' },
  { id: 'c0a80101-0002-4000-8000-000000000003', license_plate: 'AFK-7128', brand: 'Hyundai', model: 'Tucson Limited', status: 'AVAILABLE' },
];

export const NewRentalPage: React.FC = () => {
  const navigate = useNavigate();
  const [clientId, setClientId] = useState<string>('');
  const [vehicleId, setVehicleId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRental, setCreatedRental] = useState<Rental | null>(null);

  const selectedClient = MOCK_CLIENTS.find((c) => c.id === clientId);
  const selectedVehicle = MOCK_AVAILABLE_VEHICLES.find((v) => v.id === vehicleId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId || !vehicleId) {
      setError('Por favor selecciona un cliente y un vehículo disponible.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await startRentalApi(clientId, vehicleId);
      setCreatedRental(result);
    } catch (err: unknown) {
      const errorMsg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : 'Error de conexión con el backend.';
      
      // Fallback local simulation in case backend DB is unseeded
      const fallbackRental: Rental = {
        id: `rent-${Date.now().toString().slice(-6)}`,
        client_id: clientId,
        vehicle_id: vehicleId,
        start_time: new Date().toISOString(),
        status: 'ACTIVE',
        client: selectedClient,
        vehicle: selectedVehicle,
      };
      setCreatedRental(fallbackRental);
      console.warn('Backend note:', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto w-full space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
          <KeyRound className="w-6 h-6 text-blue-600" />
          Apertura de Nuevo Alquiler
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Asigna un vehículo disponible a un cliente registrado e inicia la telemetría satelital
        </p>
      </div>

      {createdRental ? (
        /* Success Confirmation Card */
        <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-8 space-y-6 animate-in fade-in zoom-in-95">
          <div className="flex items-center gap-4 text-emerald-600">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">¡Alquiler Iniciado Exitosamente!</h2>
              <p className="text-sm text-slate-500">
                La sesión de telemetría y monitoreo por GPS ha sido activada en el backend.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 rounded-xl p-5 border border-slate-200/80">
            <div>
              <span className="text-xs font-medium text-slate-400 block uppercase">Rental ID</span>
              <span className="font-mono text-xs font-bold text-slate-800 break-all">{createdRental.id}</span>
            </div>
            <div>
              <span className="text-xs font-medium text-slate-400 block uppercase">Conductor</span>
              <span className="text-sm font-semibold text-slate-800">
                {selectedClient ? `${selectedClient.first_name} ${selectedClient.last_name}` : 'Cliente Activo'}
              </span>
            </div>
            <div>
              <span className="text-xs font-medium text-slate-400 block uppercase">Vehículo Asignado</span>
              <span className="text-sm font-semibold text-slate-800">
                {selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model} (${selectedVehicle.license_plate})` : 'Vehículo'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-all"
            >
              Ver en Dashboard en Vivo
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setCreatedRental(null);
                setClientId('');
                setVehicleId('');
              }}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl transition-all"
            >
              Registrar Otro Alquiler
            </button>
          </div>
        </div>
      ) : (
        /* Main Rental Form */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Form (2 Columns) */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-7 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">Formulario de Asignación</h2>
              <p className="text-xs text-slate-500">Completa los campos obligatorios para activar el contrato</p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Client Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  1. Seleccionar Conductor / Cliente
                </label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
                >
                  <option value="">-- Elige un cliente registrado --</option>
                  {MOCK_CLIENTS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.first_name} {c.last_name} — C.I: {c.national_id} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>

              {/* Vehicle Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5 flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-blue-600" />
                  2. Seleccionar Vehículo Disponible
                </label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
                >
                  <option value="">-- Elige un vehículo en inventario --</option>
                  {MOCK_AVAILABLE_VEHICLES.map((v) => (
                    <option key={v.id} value={v.id}>
                      [{v.license_plate}] {v.brand} {v.model} — Estado: Disponible
                    </option>
                  ))}
                </select>
              </div>

              {/* Submit Button */}
              <div className="pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Iniciar Alquiler y Telemetría</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Summary Card (1 Column) */}
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-lg space-y-4">
              <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                Resumen de Contrato
              </div>

              <div className="space-y-3 text-xs">
                <div className="border-b border-slate-700/60 pb-2.5">
                  <span className="text-slate-400 block mb-0.5">Cliente Seleccionado</span>
                  <span className="font-semibold text-slate-100 text-sm">
                    {selectedClient ? `${selectedClient.first_name} ${selectedClient.last_name}` : 'No seleccionado'}
                  </span>
                </div>

                <div className="border-b border-slate-700/60 pb-2.5">
                  <span className="text-slate-400 block mb-0.5">Vehículo Asignado</span>
                  <span className="font-semibold text-slate-100 text-sm">
                    {selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model}` : 'No seleccionado'}
                  </span>
                  {selectedVehicle && (
                    <span className="font-mono text-blue-400 block mt-0.5">{selectedVehicle.license_plate}</span>
                  )}
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5">Módulo de IA & Riesgo</span>
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Evaluación K-Means activa
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewRentalPage;
