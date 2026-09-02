import React, { useState, useEffect } from 'react';
import { Car, AlertCircle, Save, CheckCircle2, Wrench } from 'lucide-react';
import { Vehicle } from '../../services/api';
import BaseModal from '../common/BaseModal';
import SearchableSelect, { SearchableSelectOption } from '../common/SearchableSelect';
import {
  validateEcuadorianLicensePlate,
  formatEcuadorianLicensePlate,
} from '../../utils/validators';

interface EditVehicleModalProps {
  isOpen: boolean;
  vehicle: Vehicle | null;
  onClose: () => void;
  onSave: (updated: Vehicle) => void;
}

export const EditVehicleModal: React.FC<EditVehicleModalProps> = ({
  isOpen,
  vehicle,
  onClose,
  onSave,
}) => {
  const [cachedVehicle, setCachedVehicle] = useState<Vehicle | null>(vehicle);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [status, setStatus] = useState<Vehicle['status']>('AVAILABLE');

  const [touched, setTouched] = useState({
    license_plate: false,
    brand: false,
    model: false,
  });

  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    if (vehicle) {
      setCachedVehicle(vehicle);
      setBrand(vehicle.brand);
      setModel(vehicle.model);
      setLicensePlate(vehicle.license_plate);
      setStatus(vehicle.status);
      setTouched({ license_plate: false, brand: false, model: false });
      setHasSubmitted(false);
    }
  }, [vehicle]);

  const activeVehicle = vehicle || cachedVehicle;
  if (!activeVehicle) return null;

  const isRented = activeVehicle.status === 'RENTED';

  // Plate Validation
  const plateValidation = validateEcuadorianLicensePlate(licensePlate);
  const hasPlateData = licensePlate.trim().length > 0;
  const showPlateError = !plateValidation.isValid && ((touched.license_plate && hasPlateData) || hasSubmitted);
  const showPlateSuccess = plateValidation.isValid && hasPlateData;

  const statusOptions: SearchableSelectOption[] = [
    {
      value: 'AVAILABLE',
      label: 'Disponible para alquiler',
      badge: (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> Activo
        </span>
      ),
      keywords: ['disponible', 'activo', 'operativo'],
    },
    {
      value: 'MAINTENANCE',
      label: 'En Taller / Mantenimiento',
      badge: (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Wrench className="w-3.5 h-3.5" /> Taller
        </span>
      ),
      keywords: ['mantenimiento', 'taller', 'reparacion'],
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!plateValidation.isValid || brand.trim().length < 2 || model.trim().length < 2) {
      return;
    }

    onSave({
      ...activeVehicle,
      brand: brand.trim(),
      model: model.trim(),
      license_plate: formatEcuadorianLicensePlate(licensePlate),
      status: isRented ? 'RENTED' : status,
    });
    onClose();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Vehículo"
      subtitle={`Placa: ${activeVehicle.license_plate}`}
      maxWidth="md"
      icon={<Car className="w-5.5 h-5.5 stroke-[2] text-blue-600" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* License Plate */}
        <div>
          <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
            Placa Vehicular (Ecuador - ANT)
          </label>
          <div className="relative">
            <input
              type="text"
              required
              maxLength={8}
              value={licensePlate}
              onBlur={() => setTouched({ ...touched, license_plate: true })}
              onChange={(e) => {
                const formatted = formatEcuadorianLicensePlate(e.target.value);
                setLicensePlate(formatted);
              }}
              className={`w-full pl-3.5 pr-10 py-2.5 text-[0.9rem] rounded-xl font-mono uppercase text-slate-800 transition-all focus:outline-none ${
                showPlateSuccess
                  ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                  : showPlateError
                  ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                  : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
              }`}
            />
            {showPlateSuccess && (
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
            {showPlateError && (
              <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
          </div>
          {showPlateError ? (
            <span className="flex items-center gap-1 text-[0.75rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {plateValidation.error || 'Formato de placa inválido.'}
            </span>
          ) : (
            <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
              Normativa ANT: 3 letras (inicial provincial) + 3 o 4 dígitos (Ej. GBA-4821).
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Marca
            </label>
            <input
              type="text"
              required
              value={brand}
              onBlur={() => setTouched({ ...touched, brand: true })}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
            />
          </div>
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Modelo
            </label>
            <input
              type="text"
              required
              value={model}
              onBlur={() => setTouched({ ...touched, model: true })}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
            />
          </div>
        </div>

        <div>
          <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
            Estado Operativo
          </label>
          {isRented ? (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[0.85rem] text-blue-800 font-medium flex items-center gap-2">
              <AlertCircle className="w-4.5 h-4.5 text-blue-600 flex-shrink-0" />
              <span>
                Vehículo <strong>En Ruta Activa</strong>. El estado cambiará automáticamente cuando se finalice el contrato.
              </span>
            </div>
          ) : (
            <SearchableSelect
              options={statusOptions}
              value={status}
              onChange={(val) => setStatus(val as Vehicle['status'])}
              searchPlaceholder="Buscar estado..."
            />
          )}
        </div>

        <div className="pt-2 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 text-[0.9rem] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 px-4 py-2.5 text-[0.9rem] font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4.5 h-4.5" />
            Guardar Cambios
          </button>
        </div>
      </form>
    </BaseModal>
  );
};

export default EditVehicleModal;
