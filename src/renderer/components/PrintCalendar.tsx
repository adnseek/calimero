import { useMemo, useState } from 'react';
import { format, eachDayOfInterval } from 'date-fns';
import { de } from 'date-fns/locale';
import type { Department, ShiftType, WeekScheduleRow, AbsenceType } from '../../shared/types';

const ABSENCE_COLORS: Record<NonNullable<AbsenceType>, { color: string; label: string }> = {
  krank: { color: '#EF4444', label: 'Krank' },
  urlaub: { color: '#0EA5E9', label: 'Urlaub' },
  frei: { color: '#94A3B8', label: 'Frei' },
  fortbildung: { color: '#8B5CF6', label: 'Fortb.' },
};

const MIN_STAFF = 3;

interface PrintCalendarProps {
  department: Department;
  schedule: WeekScheduleRow[];
  shiftTypes: ShiftType[];
  weekStart: Date;
  weekEnd: Date;
  weekNumber: string;
}

interface StaffingWarning {
  day: string;
  hour: number;
  staffCount: number;
  shiftName?: string;
}

export default function PrintCalendar({
  department,
  schedule,
  shiftTypes,
  weekStart,
  weekEnd,
  weekNumber,
}: PrintCalendarProps) {
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
  const [showWarnings, setShowWarnings] = useState(true);

  // Calculate staffing per shift type for each day
  const staffingByShift = useMemo(() => {
    const data: Record<string, Record<string, Array<{ name: string; color: string }>>> = {};

    days.forEach((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      data[dateStr] = {};

      // Initialize with shift type names
      shiftTypes.forEach((st) => {
        data[dateStr][st.name] = [];
      });

      schedule.forEach((row) => {
        const entry = row.entries[dateStr];
        if (!entry) return;

        // Skip absences
        if (entry.absence_type) return;

        if (entry.shift_type) {
          const employeeName = `${row.employee.first_name.charAt(0)}. ${row.employee.last_name}`;
          if (data[dateStr][entry.shift_type.name]) {
            data[dateStr][entry.shift_type.name].push({
              name: employeeName,
              color: entry.shift_type.color,
            });
          }
        }
      });
    });

    return data;
  }, [days, schedule, shiftTypes]);

  // Find shifts with less than MIN_STAFF
  const warnings = useMemo(() => {
    const result: StaffingWarning[] = [];

    days.forEach((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');

      shiftTypes.forEach((st, idx) => {
        const staff = staffingByShift[dateStr]?.[st.name] || [];
        if (staff.length < MIN_STAFF && staff.length > 0) {
          result.push({
            day: format(day, 'EEEE, dd.MM.', { locale: de }),
            hour: idx, // Reusing hour field for shift index
            staffCount: staff.length,
            shiftName: st.name,
          });
        }
      });
    });

    return result;
  }, [days, staffingByShift, shiftTypes]);

  const handlePrint = () => {
    window.print();
  };

  const getShiftDisplay = (row: WeekScheduleRow, dateStr: string) => {
    const entry = row.entries[dateStr];
    if (!entry) return { text: '', bg: 'white', color: 'black' };

    if (entry.absence_type) {
      const absence = ABSENCE_COLORS[entry.absence_type];
      return {
        text: absence.label,
        bg: absence.color,
        color: 'white',
      };
    }

    if (entry.shift_type) {
      return {
        text: entry.shift_type.name,
        bg: entry.shift_type.color,
        color: 'white',
      };
    }

    if (entry.custom_start && entry.custom_end) {
      return {
        text: `${entry.custom_start}-${entry.custom_end}`,
        bg: '#6B7280',
        color: 'white',
      };
    }

    return { text: '', bg: 'white', color: 'black' };
  };

  return (
    <div className="space-y-6">
      {/* Warnings Section - Hidden during print */}
      {warnings.length > 0 && showWarnings && (
        <div className="no-print bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 rounded-xl p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h3 className="font-semibold text-amber-800 dark:text-amber-300">
                  Besetzungswarnung: Weniger als {MIN_STAFF} Mitarbeiter
                </h3>
                <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                  An folgenden Zeiten sind weniger als {MIN_STAFF} Mitarbeiter eingeplant:
                </p>
                <ul className="mt-2 space-y-1">
                  {warnings.slice(0, 10).map((w, idx) => (
                    <li key={idx} className="text-sm text-amber-700 dark:text-amber-400 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      <span className="font-medium">{w.day}</span>
                      <span>{w.shiftName}</span>
                      <span className="text-amber-600 dark:text-amber-500">
                        (nur {w.staffCount} {w.staffCount === 1 ? 'Person' : 'Personen'})
                      </span>
                    </li>
                  ))}
                  {warnings.length > 10 && (
                    <li className="text-sm text-amber-600 dark:text-amber-500 font-medium">
                      ... und {warnings.length - 10} weitere Schichten
                    </li>
                  )}
                </ul>
              </div>
            </div>
            <button
              onClick={() => setShowWarnings(false)}
              className="text-amber-600 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Print Controls - Hidden during print */}
      <div className="no-print flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Druckvorschau</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            A3-Querformat optimiert
          </p>
        </div>
        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          Drucken
        </button>
      </div>

      {/* Print Preview / Actual Print Content */}
      <div className="print-container bg-white rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-6 print:shadow-none print:border-none print:rounded-none print:p-0">
        {/* Header */}
        <div className="mb-6 print:mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 print:text-xl">
                {department.name} - Wochenplan
              </h1>
              <p className="text-gray-600 print:text-sm">
                KW {weekNumber} ({format(weekStart, 'dd.MM.yyyy')} - {format(weekEnd, 'dd.MM.yyyy')})
              </p>
            </div>
            <div
              className="w-4 h-4 rounded print:w-3 print:h-3"
              style={{ backgroundColor: department.color }}
            />
          </div>
        </div>

        {/* Shift-based Calendar for Print */}
        <div className="overflow-x-auto">
          <table className="w-full print-table border-collapse text-sm">
            <thead>
              <tr>
                <th className="border border-gray-300 px-2 py-1 text-left bg-gray-100 font-semibold w-20 print:w-16">
                  Schicht
                </th>
                {days.map((day) => (
                  <th
                    key={day.toISOString()}
                    className="border border-gray-300 px-2 py-1 text-center bg-gray-100 font-semibold"
                  >
                    <div>{format(day, 'EEEE', { locale: de })}</div>
                    <div className="font-normal text-gray-600 text-xs">{format(day, 'dd.MM.')}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shiftTypes.map((shiftType) => (
                <tr key={shiftType.id}>
                  <td className="border border-gray-300 px-2 py-2 bg-gray-50">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded flex-shrink-0"
                        style={{ backgroundColor: shiftType.color }}
                      />
                      <div>
                        <div className="font-semibold text-sm">{shiftType.name}</div>
                        <div className="text-xs text-gray-500">{shiftType.start_time}-{shiftType.end_time}</div>
                      </div>
                    </div>
                  </td>
                  {days.map((day) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const staff = staffingByShift[dateStr]?.[shiftType.name] || [];
                    const isUnderStaffed = staff.length > 0 && staff.length < MIN_STAFF;

                    return (
                      <td
                        key={dateStr}
                        className={`border border-gray-300 px-2 py-1 text-xs align-top ${
                          isUnderStaffed ? 'bg-amber-100' : ''
                        }`}
                      >
                        <div className="space-y-0.5">
                          {staff.map((person, idx) => (
                            <div
                              key={idx}
                              className="px-1.5 py-0.5 rounded text-white text-[11px] font-medium"
                              style={{ backgroundColor: person.color }}
                            >
                              {person.name}
                            </div>
                          ))}
                          {staff.length === 0 && (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
                        <div className="mt-1 text-[10px] text-gray-500 font-medium">
                          ({staff.length} MA)
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Absences Section */}
        <div className="mt-6 print:mt-4">
          <h3 className="font-semibold text-gray-700 mb-2 text-sm">Abwesenheiten diese Woche</h3>
          <div className="grid grid-cols-7 gap-2">
            {days.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const absences = schedule.filter((row) => row.entries[dateStr]?.absence_type);

              return (
                <div key={dateStr} className="text-xs">
                  <div className="font-medium text-gray-600 mb-1">{format(day, 'EEE', { locale: de })}</div>
                  {absences.length === 0 ? (
                    <span className="text-gray-400">-</span>
                  ) : (
                    absences.map((row) => {
                      const entry = row.entries[dateStr];
                      const absence = ABSENCE_COLORS[entry.absence_type!];
                      return (
                        <div key={row.employee.id} className="flex items-center gap-1 mb-0.5">
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: absence.color }}
                          />
                          <span className="truncate">
                            {row.employee.first_name.charAt(0)}. {row.employee.last_name}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 print:mt-4 flex flex-wrap gap-4 print:gap-2">
          <span className="text-sm font-medium text-gray-700 print:text-xs">Abwesenheiten:</span>
          {Object.entries(ABSENCE_COLORS).map(([key, val]) => (
            <div key={key} className="flex items-center gap-2 print:gap-1">
              <span
                className="w-4 h-4 rounded print:w-3 print:h-3"
                style={{ backgroundColor: val.color }}
              />
              <span className="text-sm text-gray-600 print:text-xs">{val.label}</span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-gray-200 text-xs text-gray-400 print:mt-4 print:pt-2">
          Erstellt am {format(new Date(), 'dd.MM.yyyy HH:mm', { locale: de })}
        </div>
      </div>

      {/* Print Instructions */}
      <div className="no-print bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h4 className="font-medium text-blue-800 dark:text-blue-300 mb-2">Drucktipps</h4>
        <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
          <li>Papierformat "A3" und Ausrichtung "Querformat" für beste Ergebnisse</li>
          <li>Aktivieren Sie "Hintergrundgrafiken drucken" für die Farbcodierung</li>
          <li>Deaktivieren Sie Kopf- und Fußzeilen für ein sauberes Layout</li>
        </ul>
      </div>
    </div>
  );
}
