import { useState, useRef, useEffect } from 'react';
import { format, eachDayOfInterval, isToday, isWeekend } from 'date-fns';
import { de } from 'date-fns/locale';
import type { ShiftType, WeekScheduleRow, ScheduleEntryWithDetails, AbsenceType } from '../../shared/types';

interface CalendarViewProps {
  schedule: WeekScheduleRow[];
  shiftTypes: ShiftType[];
  weekStart: Date;
  weekEnd: Date;
  onCreateEntry: (
    employeeId: number,
    date: string,
    shiftTypeId: number | null,
    customStart: string | null,
    customEnd: string | null,
    absenceType: AbsenceType,
    note: string | null
  ) => Promise<unknown>;
  onDeleteEntry: (id: number) => Promise<void>;
  onRefresh: () => void;
}

interface EditingCell {
  employeeId: number;
  date: string;
  entry: ScheduleEntryWithDetails | null;
}

const ABSENCE_OPTIONS: { value: NonNullable<AbsenceType>; label: string; color: string; shortLabel: string }[] = [
  { value: 'krank', label: 'Krank', shortLabel: 'K', color: '#EF4444' },
  { value: 'urlaub', label: 'Urlaub', shortLabel: 'U', color: '#0EA5E9' },
  { value: 'frei', label: 'Frei', shortLabel: 'F', color: '#94A3B8' },
  { value: 'fortbildung', label: 'Fortbildung', shortLabel: 'FB', color: '#8B5CF6' },
];

export default function CalendarView({
  schedule,
  shiftTypes,
  weekStart,
  weekEnd,
  onCreateEntry,
  onDeleteEntry,
  onRefresh,
}: CalendarViewProps) {
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setEditingCell(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCellClick = (
    employeeId: number,
    date: string,
    entry: ScheduleEntryWithDetails | null
  ) => {
    setEditingCell({ employeeId, date, entry });
  };

  const handleSelectShift = async (shiftTypeId: number) => {
    if (!editingCell) return;
    await onCreateEntry(
      editingCell.employeeId,
      editingCell.date,
      shiftTypeId,
      null,
      null,
      null,
      null
    );
    setEditingCell(null);
    onRefresh();
  };

  const handleSelectAbsence = async (absenceType: NonNullable<AbsenceType>) => {
    if (!editingCell) return;
    await onCreateEntry(
      editingCell.employeeId,
      editingCell.date,
      null,
      null,
      null,
      absenceType,
      null
    );
    setEditingCell(null);
    onRefresh();
  };

  const handleClear = async () => {
    if (!editingCell?.entry) return;
    await onDeleteEntry(editingCell.entry.id);
    setEditingCell(null);
    onRefresh();
  };

  const getCellDisplay = (entry: ScheduleEntryWithDetails | null) => {
    if (!entry) return null;

    if (entry.absence_type) {
      const absence = ABSENCE_OPTIONS.find(a => a.value === entry.absence_type);
      return {
        label: absence?.shortLabel || entry.absence_type,
        color: absence?.color || '#6B7280',
      };
    }

    if (entry.shift_type) {
      return {
        label: entry.shift_type.name.charAt(0),
        color: entry.shift_type.color,
      };
    }

    if (entry.custom_start && entry.custom_end) {
      return {
        label: entry.custom_start.slice(0, 5),
        color: '#6B7280',
      };
    }

    return null;
  };

  if (schedule.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-white rounded-xl border border-gray-200">
        <div className="text-center">
          <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <p className="text-gray-500 font-medium">Keine Mitarbeiter</p>
          <p className="text-sm text-gray-400">Fügen Sie erst Mitarbeiter hinzu</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Calendar Grid */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header Row - Days */}
        <div className="grid grid-cols-8 border-b border-gray-200">
          <div className="p-3 bg-gray-50 border-r border-gray-200">
            <span className="text-xs font-semibold text-gray-500 uppercase">Mitarbeiter</span>
          </div>
          {days.map((day) => {
            const dayIsToday = isToday(day);
            const dayIsWeekend = isWeekend(day);
            return (
              <div
                key={day.toISOString()}
                className={`p-2 text-center border-r border-gray-200 last:border-r-0 ${
                  dayIsToday ? 'bg-blue-50' : dayIsWeekend ? 'bg-gray-50' : 'bg-gray-50'
                }`}
              >
                <div className={`text-xs font-medium ${dayIsToday ? 'text-blue-600' : 'text-gray-500'}`}>
                  {format(day, 'EEE', { locale: de })}
                </div>
                <div className={`text-lg font-bold ${dayIsToday ? 'text-blue-700' : 'text-gray-900'}`}>
                  {format(day, 'd')}
                </div>
              </div>
            );
          })}
        </div>

        {/* Employee Rows */}
        {schedule.map((row) => (
          <div key={row.employee.id} className="grid grid-cols-8 border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50">
            {/* Employee Name */}
            <div className="p-3 border-r border-gray-200 bg-white">
              <div className="font-medium text-sm text-gray-900 truncate">
                {row.employee.last_name}
              </div>
              <div className="text-xs text-gray-500 truncate">
                {row.employee.first_name}
              </div>
            </div>

            {/* Day Cells */}
            {days.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const entry = row.entries[dateStr];
              const cellDisplay = getCellDisplay(entry);
              const isEditing = editingCell?.employeeId === row.employee.id && editingCell?.date === dateStr;
              const dayIsToday = isToday(day);
              const dayIsWeekend = isWeekend(day);

              return (
                <div
                  key={dateStr}
                  className={`relative p-1 border-r border-gray-100 last:border-r-0 ${
                    dayIsToday ? 'bg-blue-50/30' : dayIsWeekend ? 'bg-gray-50/50' : ''
                  }`}
                >
                  <button
                    onClick={() => handleCellClick(row.employee.id, dateStr, entry)}
                    className={`w-full h-12 rounded-lg flex items-center justify-center text-sm font-bold transition-all ${
                      cellDisplay
                        ? 'text-white shadow-sm hover:shadow-md hover:scale-105'
                        : 'border-2 border-dashed border-gray-200 text-gray-300 hover:border-blue-300 hover:text-blue-400 hover:bg-blue-50'
                    }`}
                    style={cellDisplay ? { backgroundColor: cellDisplay.color } : undefined}
                  >
                    {cellDisplay?.label || '+'}
                  </button>

                  {/* Inline Popover */}
                  {isEditing && (
                    <div
                      ref={popoverRef}
                      className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-1 w-48 bg-white rounded-xl shadow-xl border border-gray-200 py-2 animate-in fade-in slide-in-from-top-2"
                    >
                      {/* Shifts */}
                      <div className="px-2 pb-2 border-b border-gray-100">
                        <div className="text-[10px] font-semibold text-gray-400 uppercase px-2 mb-1">Schicht</div>
                        <div className="grid grid-cols-3 gap-1">
                          {shiftTypes.map((st) => (
                            <button
                              key={st.id}
                              onClick={() => handleSelectShift(st.id)}
                              className="p-2 rounded-lg text-white text-xs font-bold hover:scale-105 transition-transform"
                              style={{ backgroundColor: st.color }}
                              title={`${st.name} (${st.start_time}-${st.end_time})`}
                            >
                              {st.name.slice(0, 2)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Absences */}
                      <div className="px-2 py-2 border-b border-gray-100">
                        <div className="text-[10px] font-semibold text-gray-400 uppercase px-2 mb-1">Abwesend</div>
                        <div className="grid grid-cols-2 gap-1">
                          {ABSENCE_OPTIONS.map((absence) => (
                            <button
                              key={absence.value}
                              onClick={() => handleSelectAbsence(absence.value)}
                              className="p-2 rounded-lg text-white text-xs font-bold hover:scale-105 transition-transform"
                              style={{ backgroundColor: absence.color }}
                            >
                              {absence.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Clear */}
                      {entry && (
                        <div className="px-2 pt-2">
                          <button
                            onClick={handleClear}
                            className="w-full p-2 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            Eintrag löschen
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 px-1">
        {shiftTypes.map((st) => (
          <div key={st.id} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded" style={{ backgroundColor: st.color }} />
            <span className="text-xs text-gray-600">{st.name}</span>
          </div>
        ))}
        <div className="w-px h-4 bg-gray-200 mx-1" />
        {ABSENCE_OPTIONS.map((a) => (
          <div key={a.value} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded" style={{ backgroundColor: a.color }} />
            <span className="text-xs text-gray-600">{a.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
