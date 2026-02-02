import { format, eachDayOfInterval, isToday, isWeekend } from 'date-fns';
import { de } from 'date-fns/locale';
import type { ShiftType, WeekScheduleRow, AbsenceType } from '../../shared/types';

interface WeekOverviewProps {
  schedule: WeekScheduleRow[];
  shiftTypes: ShiftType[];
  weekStart: Date;
  weekEnd: Date;
}

const ABSENCE_COLORS: Record<NonNullable<AbsenceType>, string> = {
  krank: '#EF4444',
  urlaub: '#0EA5E9',
  frei: '#94A3B8',
  fortbildung: '#8B5CF6',
};

export default function WeekOverview({
  schedule,
  shiftTypes,
  weekStart,
  weekEnd,
}: WeekOverviewProps) {
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  // Calculate shift statistics for each day
  const getDayStats = (dateStr: string) => {
    const stats: Record<string, number> = {};
    let total = 0;

    schedule.forEach((row) => {
      const entry = row.entries[dateStr];
      if (entry) {
        if (entry.absence_type) {
          stats[entry.absence_type] = (stats[entry.absence_type] || 0) + 1;
        } else if (entry.shift_type) {
          stats[entry.shift_type.name] = (stats[entry.shift_type.name] || 0) + 1;
        } else if (entry.custom_start) {
          stats['Individuell'] = (stats['Individuell'] || 0) + 1;
        }
        total++;
      }
    });

    return { stats, total };
  };

  // Get color for shift name
  const getShiftColor = (name: string) => {
    if (name in ABSENCE_COLORS) {
      return ABSENCE_COLORS[name as NonNullable<AbsenceType>];
    }
    const shift = shiftTypes.find((st) => st.name === name);
    if (shift) return shift.color;
    if (name === 'Individuell') return '#6B7280';
    return '#9CA3AF';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">Wochenübersicht</h3>
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const { stats, total } = getDayStats(dateStr);
          const dayIsToday = isToday(day);
          const dayIsWeekend = isWeekend(day);

          return (
            <div
              key={dateStr}
              className={`rounded-lg p-3 ${
                dayIsToday
                  ? 'bg-blue-50 border-2 border-blue-300'
                  : dayIsWeekend
                  ? 'bg-gray-50'
                  : 'bg-gray-50/50'
              }`}
            >
              {/* Day Header */}
              <div className="text-center mb-2">
                <div className={`text-xs font-medium ${dayIsToday ? 'text-blue-600' : 'text-gray-500'}`}>
                  {format(day, 'EEE', { locale: de })}
                </div>
                <div className={`text-lg font-bold ${dayIsToday ? 'text-blue-700' : 'text-gray-900'}`}>
                  {format(day, 'd')}
                </div>
              </div>

              {/* Shift Stats */}
              <div className="space-y-1">
                {Object.entries(stats).map(([name, count]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getShiftColor(name) }}
                      />
                      <span className="text-gray-600 truncate max-w-[60px]">{name}</span>
                    </div>
                    <span className="font-semibold text-gray-900">{count}</span>
                  </div>
                ))}
                {total === 0 && (
                  <div className="text-xs text-gray-400 text-center">-</div>
                )}
              </div>

              {/* Total */}
              {total > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-200 text-center">
                  <span className="text-xs text-gray-500">Gesamt: </span>
                  <span className="text-xs font-bold text-gray-700">{total}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary Bar */}
      <div className="mt-4 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Mitarbeiter gesamt:</span>
          <span className="font-semibold text-gray-900">{schedule.length}</span>
        </div>
      </div>
    </div>
  );
}
