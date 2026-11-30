import { Check } from 'lucide-react';

interface ConfirmButtonProps {
  onConfirm: () => void;
  disabled: boolean;
  label?: string;
}

export function ConfirmButton({
  onConfirm,
  disabled,
  label = '✅ Confirm & Save',
}: ConfirmButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onConfirm}
      className="flex-1 min-h-[48px] rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold px-4 py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
    >
      <Check className="w-5 h-5" />
      <span>{disabled ? 'Saving...' : label}</span>
    </button>
  );
}
