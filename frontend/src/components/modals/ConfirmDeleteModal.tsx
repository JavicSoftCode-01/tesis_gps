import React from 'react';
import { Trash2 } from 'lucide-react';
import BaseModal from '../common/BaseModal';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  itemName: string;
  itemDetail?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  itemName,
  itemDetail,
  onClose,
  onConfirm,
}) => {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle="Confirmación de acción irreversible"
      maxWidth="md"
      icon={<Trash2 className="w-5.5 h-5.5 stroke-[2.2] text-red-600" />}
    >
      <div className="space-y-5">
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-1">
          <p className="text-[0.9rem] font-semibold text-slate-800">
            ¿Estás seguro de que deseas eliminar este registro?
          </p>
          <p className="text-[0.85rem] text-slate-600 font-medium">
            <strong className="text-slate-900">{itemName}</strong> {itemDetail && `(${itemDetail})`}
          </p>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[0.9rem] rounded-xl transition-all cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-bold text-[0.9rem] rounded-xl shadow-sm transition-all cursor-pointer"
          >
            Eliminar
          </button>
        </div>
      </div>
    </BaseModal>
  );
};

export default ConfirmDeleteModal;
