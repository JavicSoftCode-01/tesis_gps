import React, { useState, useEffect } from 'react';
import { X, UserCheck, Save } from 'lucide-react';
import { Client } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  validateEcuadorianCedula,
  validatePersonName,
  validatePhoneNumber,
} from '../../utils/validators';

export interface ExtendedClient extends Client {
  is_active?: boolean;
  risk_level?: 'Bajo' | 'Medio' | 'Alto';
  is_sanctioned?: boolean;
}

interface EditClientModalProps {
  isOpen: boolean;
  client: ExtendedClient | null;
  onClose: () => void;
  onSave: (updated: ExtendedClient) => void;
}

export const EditClientModal: React.FC<EditClientModalProps> = ({
  isOpen,
  client,
  onClose,
  onSave,
}) => {
  const { showToast } = useToast();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [phone, setPhone] = useState('');
  const [isSanctioned, setIsSanctioned] = useState(false);

  useEffect(() => {
    if (client) {
      setFirstName(client.first_name);
      setLastName(client.last_name);
      setNationalId(client.national_id);
      setPhone(client.phone);
      setIsSanctioned(!!client.is_sanctioned);
    }
  }, [client]);

  if (!isOpen || !client) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validate Cedula (Module 10)
    const cedulaCheck = validateEcuadorianCedula(nationalId);
    if (!cedulaCheck.isValid) {
      showToast(cedulaCheck.error || 'Cédula inválida.', 'warning', 5000);
      return;
    }

    // 2. Validate First Name
    const firstNameCheck = validatePersonName(firstName, 'El nombre');
    if (!firstNameCheck.isValid) {
      showToast(firstNameCheck.error || 'Nombre inválido.', 'warning', 5000);
      return;
    }

    // 3. Validate Last Name
    const lastNameCheck = validatePersonName(lastName, 'El apellido');
    if (!lastNameCheck.isValid) {
      showToast(lastNameCheck.error || 'Apellido inválido.', 'warning', 5000);
      return;
    }

    // 4. Validate Phone
    const phoneCheck = validatePhoneNumber(phone);
    if (!phoneCheck.isValid) {
      showToast(phoneCheck.error || 'Teléfono inválido.', 'warning', 5000);
      return;
    }

    onSave({
      ...client,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      national_id: nationalId.trim(),
      phone: phone.trim(),
      is_sanctioned: isSanctioned,
      risk_level: isSanctioned ? 'Alto' : client.risk_level || 'Bajo',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <UserCheck className="w-5.5 h-5.5 stroke-[2]" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-[1.1rem]">Editar Conductor</h3>
              <p className="text-[0.85rem] text-slate-400 font-mono">C.I: {client.national_id}</p>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Cédula / Identificación
            </label>
            <input
              type="text"
              required
              inputMode="numeric"
              maxLength={10}
              value={nationalId}
              onChange={(e) => {
                const numeric = e.target.value.replace(/\D/g, '').slice(0, 10);
                setNationalId(numeric);
              }}
              className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-800"
            />
            <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
              10 dígitos numéricos según Registro Civil de Ecuador (Módulo 10).
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Nombres
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={firstName}
                onChange={(e) => {
                  const letters = e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '').slice(0, 40);
                  setFirstName(letters);
                }}
                className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-medium"
              />
              <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                Solo letras (3 a 40 car.).
              </span>
            </div>
            <div>
              <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Apellidos
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={lastName}
                onChange={(e) => {
                  const letters = e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '').slice(0, 40);
                  setLastName(letters);
                }}
                className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-medium"
              />
              <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                Solo letras (3 a 40 car.).
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Teléfono
            </label>
            <input
              type="text"
              required
              maxLength={17}
              value={phone}
              onChange={(e) => {
                const phoneVal = e.target.value.replace(/[^0-9+\s]/g, '').slice(0, 17);
                setPhone(phoneVal);
              }}
              className="w-full px-3.5 py-2.5 text-[0.9rem] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 font-mono"
            />
            <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
              Formato internacional: +593 9X XXX XXXX (móvil Ecuador).
            </span>
          </div>

          {/* Sanction toggle */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
            <div>
              <div className="font-bold text-[0.9rem] text-slate-900">Bloqueo / Sanción por IA</div>
              <div className="text-[0.85rem] text-slate-500">Impide al conductor aperturar nuevos contratos</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isSanctioned}
                onChange={(e) => setIsSanctioned(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600" />
            </label>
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

export default EditClientModal;
