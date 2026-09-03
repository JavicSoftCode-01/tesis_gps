import React, { useState, useEffect } from 'react';
import { UserCheck, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { Client } from '../../services/api';
import BaseModal from '../common/BaseModal';
import {
  validateEcuadorianCedula,
  validatePersonName,
  validatePhoneNumber,
  formatEcuadorianPhone,
} from '../../utils/validators';
import {
  sanitizeTextInput,
} from '../../security/inputSanitizer';

export interface ExtendedClient extends Client {
  is_active?: boolean;
  risk_level?: 'Bajo' | 'Medio' | 'Alto' | 'Sin Historial';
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
  const [cachedClient, setCachedClient] = useState<ExtendedClient | null>(client);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [phone, setPhone] = useState('');
  const [isSanctioned, setIsSanctioned] = useState(false);

  const [touched, setTouched] = useState({
    national_id: false,
    first_name: false,
    last_name: false,
    phone: false,
  });

  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    if (client) {
      setCachedClient(client);
      setFirstName(client.first_name);
      setLastName(client.last_name);
      setNationalId(client.national_id);
      setPhone(client.phone);
      setIsSanctioned(!!client.is_sanctioned);
      setTouched({ national_id: false, first_name: false, last_name: false, phone: false });
      setHasSubmitted(false);
    }
  }, [client]);

  const activeClient = client || cachedClient;
  if (!activeClient) return null;

  // Real-time validations
  const cedulaValidation = validateEcuadorianCedula(nationalId);
  const firstNameValidation = validatePersonName(firstName, 'El nombre');
  const lastNameValidation = validatePersonName(lastName, 'El apellido');
  const phoneValidation = validatePhoneNumber(phone);

  // Field Data Presence Checks
  const hasCedulaData = nationalId.trim().length > 0;
  const hasFirstNameData = firstName.trim().length > 0;
  const hasLastNameData = lastName.trim().length > 0;
  const rawPhoneDigits = phone.replace(/\D/g, '').replace(/^593/, '');
  const hasPhoneData = rawPhoneDigits.length > 0;

  // Validation Display Flags
  const showCedulaError = !cedulaValidation.isValid && ((touched.national_id && hasCedulaData) || hasSubmitted);
  const showCedulaSuccess = cedulaValidation.isValid && hasCedulaData;

  const showFirstNameError = !firstNameValidation.isValid && ((touched.first_name && hasFirstNameData) || hasSubmitted);
  const showFirstNameSuccess = firstNameValidation.isValid && hasFirstNameData;

  const showLastNameError = !lastNameValidation.isValid && ((touched.last_name && hasLastNameData) || hasSubmitted);
  const showLastNameSuccess = lastNameValidation.isValid && hasLastNameData;

  const showPhoneError = !phoneValidation.isValid && ((touched.phone && hasPhoneData) || hasSubmitted);
  const showPhoneSuccess = phoneValidation.isValid && hasPhoneData;

  const isFormValid =
    cedulaValidation.isValid &&
    firstNameValidation.isValid &&
    lastNameValidation.isValid &&
    phoneValidation.isValid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!isFormValid) {
      return;
    }

    onSave({
      ...activeClient,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      national_id: nationalId.trim(),
      phone: phone.trim(),
      is_sanctioned: isSanctioned,
      risk_level: isSanctioned ? 'Alto' : activeClient.risk_level || 'Bajo',
    });
    onClose();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Conductor"
      subtitle={`Cédula: ${activeClient.national_id}`}
      maxWidth="md"
      icon={<UserCheck className="w-5.5 h-5.5 stroke-[2] text-blue-600" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* National ID */}
        <div>
          <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
            Cédula
          </label>
          <div className="relative">
            <input
              type="text"
              required
              inputMode="numeric"
              maxLength={10}
              value={nationalId}
              onBlur={() => setTouched({ ...touched, national_id: true })}
              onChange={(e) => {
                const numeric = e.target.value.replace(/\D/g, '').slice(0, 10);
                setNationalId(numeric);
              }}
              className={`w-full pl-3.5 pr-10 py-2.5 text-[0.9rem] rounded-xl font-mono text-slate-800 transition-all focus:outline-none ${
                showCedulaSuccess
                  ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                  : showCedulaError
                  ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                  : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
              }`}
            />
            {showCedulaSuccess && (
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
            {showCedulaError && (
              <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
          </div>
          {showCedulaError ? (
            <span className="flex items-center gap-1 text-[0.75rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {cedulaValidation.error || 'Cédula inválida (Módulo 10). Debe tener 10 dígitos.'}
            </span>
          ) : (
            <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
              10 dígitos numéricos según Registro Civil de Ecuador (Módulo 10).
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* First Name */}
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Nombres
            </label>
            <div className="relative">
              <input
                type="text"
                required
                maxLength={40}
                value={firstName}
                onBlur={() => setTouched({ ...touched, first_name: true })}
                onChange={(e) => {
                  const sanitized = sanitizeTextInput(e.target.value, 40);
                  const letters = sanitized.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
                  setFirstName(letters);
                }}
                className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                  showFirstNameSuccess
                    ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                    : showFirstNameError
                    ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {showFirstNameSuccess && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              {showFirstNameError && (
                <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
            {showFirstNameError ? (
              <span className="flex items-center gap-1 text-[0.725rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                {firstNameValidation.error || 'Debe tener 3 a 40 letras.'}
              </span>
            ) : (
              <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                Solo letras (3 a 40 car.).
              </span>
            )}
          </div>

          {/* Last Name */}
          <div>
            <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Apellidos
            </label>
            <div className="relative">
              <input
                type="text"
                required
                maxLength={40}
                value={lastName}
                onBlur={() => setTouched({ ...touched, last_name: true })}
                onChange={(e) => {
                  const sanitized = sanitizeTextInput(e.target.value, 40);
                  const letters = sanitized.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
                  setLastName(letters);
                }}
                className={`w-full pl-3.5 pr-9 py-2.5 text-[0.9rem] rounded-xl text-slate-800 transition-all focus:outline-none ${
                  showLastNameSuccess
                    ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                    : showLastNameError
                    ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {showLastNameSuccess && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              {showLastNameError && (
                <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
            {showLastNameError ? (
              <span className="flex items-center gap-1 text-[0.725rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
                {lastNameValidation.error || 'Debe tener 3 a 40 letras.'}
              </span>
            ) : (
              <span className="block text-[0.725rem] text-slate-500 mt-1 font-medium">
                Solo letras (3 a 40 car.).
              </span>
            )}
          </div>
        </div>

        {/* Phone */}
        <div>
          <label className="block text-[0.85rem] font-bold uppercase tracking-wider text-slate-700 mb-1">
            Teléfono
          </label>
          <div className="relative">
            <input
              type="text"
              required
              maxLength={17}
              placeholder="+593 98 472 8192"
              value={phone}
              onBlur={() => setTouched({ ...touched, phone: true })}
              onKeyDown={(e) => {
                // Prevent deleting the '+593' prefix
                if (
                  e.key === 'Backspace' &&
                  e.currentTarget.selectionStart !== null &&
                  e.currentTarget.selectionStart <= 5 &&
                  e.currentTarget.selectionEnd !== null &&
                  e.currentTarget.selectionEnd <= 5
                ) {
                  e.preventDefault();
                }
              }}
              onChange={(e) => {
                const formatted = formatEcuadorianPhone(e.target.value);
                setPhone(formatted);
              }}
              className={`w-full pl-3.5 pr-10 py-2.5 text-[0.9rem] rounded-xl text-slate-800 font-mono transition-all focus:outline-none ${
                showPhoneSuccess
                  ? 'border border-emerald-300 bg-emerald-50/20 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                  : showPhoneError
                  ? 'border border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                  : 'border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
              }`}
            />
            {showPhoneSuccess && (
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
            {showPhoneError && (
              <AlertCircle className="w-4.5 h-4.5 text-red-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
          </div>
          {showPhoneError ? (
            <span className="flex items-center gap-1 text-[0.75rem] text-red-600 font-semibold mt-1 animate-in fade-in duration-100">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {phoneValidation.error || 'Formato telefónico inválido (+593 9X XXX XXXX).'}
            </span>
          ) : (
            <span className="block text-[0.75rem] text-slate-500 mt-1 font-medium">
              Formato internacional: +593 9X XXX XXXX (móvil Ecuador).
            </span>
          )}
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

export default EditClientModal;
