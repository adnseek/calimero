import type { ShiftType, ScheduleEntryWithDetails, AbsenceType } from '../../shared/types';

interface ScheduleCellProps {
  entry: ScheduleEntryWithDetails | null;
  shiftTypes: ShiftType[];
  onClick: () => void;
}

const ABSENCE_COLORS: Record<NonNullable<AbsenceType>, { color: string; label: string }> = {
  krank: { color: '#EF4444', label: 'Krank' },
  urlaub: { color: '#0EA5E9', label: 'Urlaub' },
  frei: { color: '#94A3B8', label: 'Frei' },
  fortbildung: { color: '#8B5CF6', label: 'Fortb.' },
};

export default function ScheduleCell({ entry, onClick }: ScheduleCellProps) {
  const getDisplayContent = () => {
    if (!entry) {
      return { label: '', color: 'transparent', textColor: 'text-gray-400 dark:text-slate-500' };
    }

    // Check for absence first
    if (entry.absence_type) {
      const absence = ABSENCE_COLORS[entry.absence_type];
      return {
        label: absence.label,
        color: absence.color,
        textColor: 'text-white',
      };
    }

    if (entry.shift_type) {
      return {
        label: entry.shift_type.name,
        color: entry.shift_type.color,
        textColor: 'text-white',
      };
    }

    if (entry.custom_start && entry.custom_end) {
      return {
        label: `${entry.custom_start}-${entry.custom_end}`,
        color: '#6B7280',
        textColor: 'text-white',
      };
    }

    return { label: '', color: 'transparent', textColor: 'text-gray-400 dark:text-slate-500' };
  };

  const { label, color, textColor } = getDisplayContent();

  return (
    <button
      onClick={onClick}
      className={`schedule-cell w-full h-10 rounded-lg flex items-center justify-center text-sm font-medium transition-all hover:ring-2 hover:ring-blue-300 dark:hover:ring-blue-500 hover:ring-offset-1 dark:hover:ring-offset-slate-800 ${
        entry ? '' : 'border-2 border-dashed border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500 hover:bg-gray-50 dark:hover:bg-slate-700'
      } ${textColor}`}
      style={entry ? { backgroundColor: color } : undefined}
    >
      {label || (
        <svg className="w-4 h-4 text-gray-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      )}
    </button>
  );
}
