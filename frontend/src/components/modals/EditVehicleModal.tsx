import React, { useState, useEffect } from 'react';
import { X, Car, AlertCircle, Save, CheckCircle2, Wrench } from 'lucide-react';
import { Vehicle } from '../../services/api';
import SearchableSelect, { SearchableSelectOption } from '../common/SearchableSelect';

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
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [status, setStatus] = useState<Vehicle['status']>('AVAILABLE');

  useEffect(() => {
    if (vehicle) {
      setBrand(vehicle.brand);
      setModel(vehicle.model);
      setLicensePlate(vehicle.license_plate);
      setStatus(vehicle.status);
    }
  }, [vehicle]);

  if (!isOpen || !vehicle) return null;

  const isRented = vehicle.status === 'RENTED';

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
    onSave({
      ...vehicle,
      brand,
      model,
      license_plate: licensePlate.toUpperCase(),
      status: isRented ? 'RENTED' : status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Car className="w-5.5 h-5.5 stroke-[2]" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-[1.1rem]">Editar Vehículo</h3>
              <p className="text-[0.85rem] text-slate-400 font-mono">{vehicle.license_plate}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Placa</label>
            <input
              type="text"
              required
              value={licensePlate}
              onChange={(e) => setLicensePlate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono uppercase text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Marca</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">Modelo</label>
              <input
                type="text"
                required
                value={model}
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
              className="flex-1 px-4 py-2.5 text-[0.9rem] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4.5 h-4.5" />
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditVehicleModal;
