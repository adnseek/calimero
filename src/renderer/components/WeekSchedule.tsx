import { useState } from 'react';
import { format, eachDayOfInterval } from 'date-fns';
import { de } from 'date-fns/locale';
import type { ShiftType, WeekScheduleRow, ScheduleEntryWithDetails, AbsenceType } from '../../shared/types';
import ScheduleCell from './ScheduleCell';
import ShiftEditModal from './ShiftEditModal';

interface WeekScheduleProps {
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
  employeeName: string;
  date: string;
  entry: ScheduleEntryWithDetails | null;
}

export default function WeekSchedule({
  schedule,
  shiftTypes,
  weekStart,
  weekEnd,
  onCreateEntry,
  onDeleteEntry,
  onRefresh,
}: WeekScheduleProps) {
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);

  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  // Calculate weekly hours for an employee
  const calculateWeeklyHours = (entries: { [date: string]: ScheduleEntryWithDetails | null }): number => {
    let totalHours = 0;
    
    Object.values(entries).forEach((entry) => {
      if (!entry) return;
      
      // Skip absences
      if (entry.absence_type) return;
      
      // Calculate hours based on shift type or custom times
      if (entry.shift_type) {
        const [startHour, startMin] = entry.shift_type.start_time.split(':').map(Number);
        const [endHour, endMin] = entry.shift_type.end_time.split(':').map(Number);
        
        let hours = endHour - startHour;
        let minutes = endMin - startMin;
        
        // Handle overnight shifts
        if (hours < 0) {
          hours += 24;
        }
        
        totalHours += hours + minutes / 60;
      } else if (entry.custom_start && entry.custom_end) {
        const [startHour, startMin] = entry.custom_start.split(':').map(Number);
        const [endHour, endMin] = entry.custom_end.split(':').map(Number);
        
        let hours = endHour - startHour;
        let minutes = endMin - startMin;
        
        if (hours < 0) {
          hours += 24;
        }
        
        totalHours += hours + minutes / 60;
      }
    });
    
    return totalHours;
  };

  const handleCellClick = (
    employeeId: number,
    employeeName: string,
    date: string,
    entry: ScheduleEntryWithDetails | null
  ) => {
    setEditingCell({ employeeId, employeeName, date, entry });
  };

  const handleSave = async (
    shiftTypeId: number | null,
    customStart: string | null,
    customEnd: string | null,
    absenceType: AbsenceType,
    note: string | null
  ) => {
    if (!editingCell) return;

    // If clearing all values, delete the entry
    if (!shiftTypeId && !customStart && !customEnd && !absenceType) {
      if (editingCell.entry) {
        await onDeleteEntry(editingCell.entry.id);
      }
    } else {
      await onCreateEntry(
        editingCell.employeeId,
        editingCell.date,
        shiftTypeId,
        customStart,
        customEnd,
        absenceType,
        note
      );
    }

    setEditingCell(null);
    onRefresh();
  };

  const handleDelete = async () => {
    if (!editingCell?.entry) return;
    await onDeleteEntry(editingCell.entry.id);
    setEditingCell(null);
    onRefresh();
  };

  if (schedule.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <svg
            className="w-16 h-16 mx-auto text-gray-300 dark:text-slate-600 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-500 dark:text-slate-400">Keine Mitarbeiter</h3>
          <p className="text-sm text-gray-400 dark:text-slate-500">Fügen Sie erst Mitarbeiter hinzu</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-700 border-b border-gray-200 dark:border-slate-600">
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-slate-300 sticky left-0 bg-gray-50 dark:bg-slate-700 z-10 min-w-[200px]">
                  Mitarbeiter
                </th>
                {days.map((day) => (
                  <th
                    key={day.toISOString()}
                    className="px-2 py-3 text-center text-sm font-semibold text-gray-700 dark:text-slate-300 min-w-[100px]"
                  >
                    <div>{format(day, 'EEE', { locale: de })}</div>
                    <div className="text-xs font-normal text-gray-500 dark:text-slate-400">{format(day, 'd.M.')}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
              {schedule.map((row) => {
                const weeklyHours = calculateWeeklyHours(row.entries);
                const targetHours = 37.7;
                const hoursDiff = weeklyHours - targetHours;
                const isOvertime = hoursDiff > 0;
                const isUndertime = hoursDiff < -0.5;
                
                return (
                  <tr key={row.employee.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-2 sticky left-0 bg-white dark:bg-slate-800 z-10 border-r border-gray-100 dark:border-slate-700">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {row.employee.last_name}, {row.employee.first_name}
                          </div>
                          {row.employee.role && (
                            <div className="text-xs text-gray-500 dark:text-slate-400">{row.employee.role}</div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-semibold ${
                            isOvertime 
                              ? 'text-orange-600 dark:text-orange-400' 
                              : isUndertime 
                              ? 'text-red-600 dark:text-red-400' 
                              : 'text-green-600 dark:text-green-400'
                          }`}>
                            {weeklyHours.toFixed(1)}h
                          </div>
                          <div className="text-xs text-gray-500 dark:text-slate-400">
                            Soll: {targetHours}h
                          </div>
                        </div>
                      </div>
                    </td>
                  {days.map((day) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const entry = row.entries[dateStr];
                    return (
                      <td key={dateStr} className="px-1 py-1">
                        <ScheduleCell
                          entry={entry}
                          shiftTypes={shiftTypes}
                          onClick={() =>
                            handleCellClick(
                              row.employee.id,
                              `${row.employee.last_name}, ${row.employee.first_name}`,
                              dateStr,
                              entry
                            )
                          }
                        />
                      </td>
                    );
                  })}
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4">
        {shiftTypes.map((st) => (
          <div key={st.id} className="flex items-center gap-2">
            <span
              className="w-4 h-4 rounded"
              style={{ backgroundColor: st.color }}
            />
            <span className="text-sm text-gray-600 dark:text-slate-400">
              {st.name} ({st.start_time} - {st.end_time})
            </span>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-gray-400" />
          <span className="text-sm text-gray-600 dark:text-slate-400">Individuelle Zeit</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-red-500" />
          <span className="text-sm text-gray-600 dark:text-slate-400">Krank</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-sky-500" />
          <span className="text-sm text-gray-600 dark:text-slate-400">Urlaub</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-slate-400" />
          <span className="text-sm text-gray-600 dark:text-slate-400">Frei</span>
        </div>
      </div>

      {/* Edit Modal */}
      {editingCell && (
        <ShiftEditModal
          employeeName={editingCell.employeeName}
          date={editingCell.date}
          entry={editingCell.entry}
          shiftTypes={shiftTypes}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditingCell(null)}
        />
      )}
    </>
  );
}
