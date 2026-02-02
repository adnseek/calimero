import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';
import type { ShiftType, ScheduleEntryWithDetails, AbsenceType } from '../../shared/types';

interface ShiftEditModalProps {
  employeeName: string;
  date: string;
  entry: ScheduleEntryWithDetails | null;
  shiftTypes: ShiftType[];
  onSave: (
    shiftTypeId: number | null,
    customStart: string | null,
    customEnd: string | null,
    absenceType: AbsenceType,
    note: string | null
  ) => Promise<void>;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

const ABSENCE_TYPES: { value: AbsenceType; label: string; color: string }[] = [
  { value: 'krank', label: 'Krank', color: '#EF4444' },
  { value: 'urlaub', label: 'Urlaub', color: '#0EA5E9' },
  { value: 'frei', label: 'Frei', color: '#94A3B8' },
  { value: 'fortbildung', label: 'Fortbildung', color: '#8B5CF6' },
];

type Mode = 'shift' | 'custom' | 'absence';

export default function ShiftEditModal({
  employeeName,
  date,
  entry,
  shiftTypes,
  onSave,
  onDelete,
  onClose,
}: ShiftEditModalProps) {
  // Determine initial mode based on entry
  const getInitialMode = (): Mode => {
    if (entry?.absence_type) return 'absence';
    if (entry?.custom_start) return 'custom';
    return 'shift';
  };

  const [mode, setMode] = useState<Mode>(getInitialMode());
  const [selectedShiftType, setSelectedShiftType] = useState<number | null>(
    entry?.shift_type_id ?? null
  );
  const [selectedAbsence, setSelectedAbsence] = useState<AbsenceType>(
    entry?.absence_type ?? null
  );
  const [customStart, setCustomStart] = useState(entry?.custom_start ?? '');
  const [customEnd, setCustomEnd] = useState(entry?.custom_end ?? '');
  const [note, setNote] = useState(entry?.note ?? '');
  const [saving, setSaving] = useState(false);

  const formattedDate = format(parseISO(date), 'EEEE, d. MMMM yyyy', { locale: de });

  const handleSave = async () => {
    setSaving(true);
    try {
      if (mode === 'shift') {
        await onSave(selectedShiftType, null, null, null, note || null);
      } else if (mode === 'custom') {
        await onSave(null, customStart || null, customEnd || null, null, note || null);
      } else {
        await onSave(null, null, null, selectedAbsence, note || null);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await onDelete();
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      await onSave(null, null, null, null, null);
    } finally {
      setSaving(false);
    }
  };

  const canSave = () => {
    if (mode === 'shift') return selectedShiftType !== null;
    if (mode === 'custom') return customStart && customEnd;
    if (mode === 'absence') return selectedAbsence !== null;
    return false;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-lg mx-4">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{employeeName}</h3>
          <p className="text-sm text-gray-500 dark:text-slate-400">{formattedDate}</p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Mode Toggle */}
          <div className="flex rounded-lg bg-gray-100 dark:bg-slate-700 p-1">
            <button
              onClick={() => setMode('shift')}
              className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                mode === 'shift'
                  ? 'bg-white dark:bg-slate-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Schicht
            </button>
            <button
              onClick={() => setMode('custom')}
              className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                mode === 'custom'
                  ? 'bg-white dark:bg-slate-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Individuelle Zeit
            </button>
            <button
              onClick={() => setMode('absence')}
              className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                mode === 'absence'
                  ? 'bg-white dark:bg-slate-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Abwesend
            </button>
          </div>

          {mode === 'shift' && (
            /* Shift Type Selection */
            <div className="grid grid-cols-2 gap-2">
              {shiftTypes.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setSelectedShiftType(st.id)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    selectedShiftType === st.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                      : 'border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: st.color }}
                    />
                    <span className="font-medium text-gray-900 dark:text-white">{st.name}</span>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                    {st.start_time} - {st.end_time}
                  </div>
                </button>
              ))}
            </div>
          )}

          {mode === 'custom' && (
            /* Custom Time Input */
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                  Von
                </label>
                <input
                  type="time"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                  Bis
                </label>
                <input
                  type="time"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {mode === 'absence' && (
            /* Absence Type Selection */
            <div className="grid grid-cols-2 gap-2">
              {ABSENCE_TYPES.map((at) => (
                <button
                  key={at.value}
                  onClick={() => setSelectedAbsence(at.value)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    selectedAbsence === at.value
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                      : 'border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: at.color }}
                    />
                    <span className="font-medium text-gray-900 dark:text-white">{at.label}</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Notiz (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="z.B. Bereitschaft, Vertretung..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            {entry && (
              <button
                onClick={handleDelete}
                disabled={saving}
                className="px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors disabled:opacity-50"
              >
                Löschen
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
            >
              Abbrechen
            </button>
            {entry && (
              <button
                onClick={handleClear}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
              >
                Leeren
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving || !canSave()}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Speichern...' : 'Speichern'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
