import { useMemo } from 'react';
import { format, eachDayOfInterval, isToday, isWeekend } from 'date-fns';
import { de } from 'date-fns/locale';
import type { ShiftType, WeekScheduleRow, AbsenceType } from '../../shared/types';

interface TimelineCalendarProps {
  schedule: WeekScheduleRow[];
  shiftTypes: ShiftType[];
  weekStart: Date;
  weekEnd: Date;
}

const ABSENCE_COLORS: Record<NonNullable<AbsenceType>, { color: string; label: string }> = {
  krank: { color: '#EF4444', label: 'Krank' },
  urlaub: { color: '#0EA5E9', label: 'Urlaub' },
  frei: { color: '#94A3B8', label: 'Frei' },
  fortbildung: { color: '#8B5CF6', label: 'Fortbildung' },
};

const MIN_STAFF = 3;

export default function TimelineCalendar({
  schedule,
  shiftTypes,
  weekStart,
  weekEnd,
}: TimelineCalendarProps) {
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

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

  // Get absences for a day
  const getAbsencesForDay = (dateStr: string) => {
    const absences: Array<{ name: string; type: NonNullable<AbsenceType> }> = [];

    schedule.forEach((row) => {
      const entry = row.entries[dateStr];
      if (entry?.absence_type) {
        absences.push({
          name: `${row.employee.first_name.charAt(0)}. ${row.employee.last_name}`,
          type: entry.absence_type,
        });
      }
    });

    return absences;
  };

  return (
    <div className="space-y-4">
      {/* Main Calendar Grid - Shift-based */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border-b border-r border-gray-200 dark:border-slate-600 px-3 py-2 text-left bg-gray-50 dark:bg-slate-700 font-semibold w-28">
                  <span className="text-xs text-gray-500 dark:text-slate-400">Schicht</span>
                </th>
                {days.map((day) => {
                  const dayIsToday = isToday(day);
                  const dayIsWeekend = isWeekend(day);

                  return (
                    <th
                      key={day.toISOString()}
                      className={`border-b border-r border-gray-200 dark:border-slate-600 last:border-r-0 px-2 py-2 text-center ${
                        dayIsToday ? 'bg-blue-50 dark:bg-blue-900/30' : dayIsWeekend ? 'bg-gray-50 dark:bg-slate-700' : 'bg-gray-50 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`text-xs font-medium ${dayIsToday ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-slate-400'}`}>
                        {format(day, 'EEEE', { locale: de })}
                      </div>
                      <div className={`text-xl font-bold ${dayIsToday ? 'text-blue-700 dark:text-blue-300' : 'text-gray-900 dark:text-white'}`}>
                        {format(day, 'd')}
                      </div>
                      <div className="text-xs text-gray-400 dark:text-slate-500">{format(day, 'MMM', { locale: de })}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shiftTypes.map((shiftType) => (
                <tr key={shiftType.id}>
                  <td className="border-b border-r border-gray-200 dark:border-slate-600 px-3 py-3 bg-gray-50 dark:bg-slate-700">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded flex-shrink-0"
                        style={{ backgroundColor: shiftType.color }}
                      />
                      <div>
                        <div className="font-semibold text-gray-900 dark:text-white">{shiftType.name}</div>
                        <div className="text-xs text-gray-500 dark:text-slate-400">
                          {shiftType.start_time}-{shiftType.end_time}
                        </div>
                      </div>
                    </div>
                  </td>
                  {days.map((day) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const staff = staffingByShift[dateStr]?.[shiftType.name] || [];
                    const isUnderStaffed = staff.length > 0 && staff.length < MIN_STAFF;
                    const dayIsToday = isToday(day);
                    const dayIsWeekend = isWeekend(day);

                    return (
                      <td
                        key={dateStr}
                        className={`border-b border-r border-gray-200 dark:border-slate-600 last:border-r-0 px-2 py-2 align-top ${
                          isUnderStaffed
                            ? 'bg-amber-50 dark:bg-amber-900/20'
                            : dayIsToday
                              ? 'bg-blue-50/30 dark:bg-blue-900/10'
                              : dayIsWeekend
                                ? 'bg-gray-50/50 dark:bg-slate-800/30'
                                : ''
                        }`}
                      >
                        <div className="space-y-1">
                          {staff.map((person, idx) => (
                            <div
                              key={idx}
                              className="px-2 py-1 rounded text-white text-xs font-medium"
                              style={{ backgroundColor: person.color }}
                            >
                              {person.name}
                            </div>
                          ))}
                          {staff.length === 0 && (
                            <span className="text-gray-400 dark:text-slate-500 text-xs">-</span>
                          )}
                        </div>
                        <div className={`mt-2 text-xs font-medium ${
                          isUnderStaffed
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-gray-500 dark:text-slate-400'
                        }`}>
                          {staff.length} MA
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Absences Row */}
              <tr>
                <td className="border-r border-gray-200 dark:border-slate-600 px-3 py-3 bg-gray-50 dark:bg-slate-700">
                  <div className="font-semibold text-gray-900 dark:text-white">Abwesend</div>
                </td>
                {days.map((day) => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const absences = getAbsencesForDay(dateStr);
                  const dayIsToday = isToday(day);
                  const dayIsWeekend = isWeekend(day);

                  return (
                    <td
                      key={dateStr}
                      className={`border-r border-gray-200 dark:border-slate-600 last:border-r-0 px-2 py-2 align-top ${
                        dayIsToday
                          ? 'bg-blue-50/30 dark:bg-blue-900/10'
                          : dayIsWeekend
                            ? 'bg-gray-50/50 dark:bg-slate-800/30'
                            : ''
                      }`}
                    >
                      <div className="space-y-1">
                        {absences.map((absence, idx) => {
                          const absenceInfo = ABSENCE_COLORS[absence.type];
                          return (
                            <div
                              key={idx}
                              className="px-2 py-1 rounded text-white text-xs font-medium"
                              style={{ backgroundColor: absenceInfo.color }}
                              title={absenceInfo.label}
                            >
                              {absence.name}
                            </div>
                          );
                        })}
                        {absences.length === 0 && (
                          <span className="text-gray-400 dark:text-slate-500 text-xs">-</span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Staffing Summary */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-4">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300 mb-3">Wochenübersicht</h3>
        <div className="grid grid-cols-7 gap-2">
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayIsToday = isToday(day);

            // Count by shift type
            const shiftCounts: Record<string, number> = {};
            const absenceCounts: Record<string, number> = {};

            schedule.forEach((row) => {
              const entry = row.entries[dateStr];
              if (!entry) return;

              if (entry.absence_type) {
                const label = ABSENCE_COLORS[entry.absence_type].label;
                absenceCounts[label] = (absenceCounts[label] || 0) + 1;
              } else if (entry.shift_type) {
                shiftCounts[entry.shift_type.name] = (shiftCounts[entry.shift_type.name] || 0) + 1;
              }
            });

            return (
              <div
                key={dateStr}
                className={`p-2 rounded-lg ${dayIsToday ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800' : 'bg-gray-50 dark:bg-slate-700'}`}
              >
                <div className="text-xs font-medium text-gray-600 dark:text-slate-300 mb-1">
                  {format(day, 'EEE', { locale: de })}
                </div>
                {shiftTypes.map((st) => {
                  const count = shiftCounts[st.name] || 0;
                  return (
                    <div key={st.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: st.color }}
                        />
                        <span className="text-gray-600 dark:text-slate-400">{st.name}</span>
                      </div>
                      <span className={`font-bold ${count < MIN_STAFF && count > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-900 dark:text-white'}`}>
                        {count}
                      </span>
                    </div>
                  );
                })}
                {Object.entries(absenceCounts).map(([name, count]) => {
                  const color = Object.values(ABSENCE_COLORS).find(a => a.label === name)?.color;
                  return (
                    <div key={name} className="flex items-center justify-between text-xs opacity-60">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: color || '#6B7280' }}
                        />
                        <span className="text-gray-600 dark:text-slate-400">{name}</span>
                      </div>
                      <span className="font-medium text-gray-700 dark:text-slate-300">{count}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 px-1">
        <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">Schichten:</span>
        {shiftTypes.map((st) => (
          <div key={st.id} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded" style={{ backgroundColor: st.color }} />
            <span className="text-xs text-gray-600 dark:text-slate-400">
              {st.name} ({st.start_time}-{st.end_time})
            </span>
          </div>
        ))}
        <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 ml-4">Abwesend:</span>
        {Object.entries(ABSENCE_COLORS).map(([key, val]) => (
          <div key={key} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded" style={{ backgroundColor: val.color }} />
            <span className="text-xs text-gray-600 dark:text-slate-400">{val.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
