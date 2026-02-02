import { useState, useEffect, useCallback } from 'react';
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks } from 'date-fns';
import { de } from 'date-fns/locale';
import Sidebar from './components/Sidebar';
import WeekSchedule from './components/WeekSchedule';
import TimelineCalendar from './components/TimelineCalendar';
import EmployeeManager from './components/EmployeeManager';
import ShiftTypeManager from './components/ShiftTypeManager';
import PrintCalendar from './components/PrintCalendar';
import { useDepartments, useShiftTypes, useEmployees, useWeekSchedule } from './hooks/useDatabase';
import type { Department } from '../shared/types';

type View = 'schedule' | 'employees' | 'shifts' | 'print';
type ScheduleViewMode = 'table' | 'calendar';

function App() {
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [view, setView] = useState<View>('schedule');
  const [scheduleViewMode, setScheduleViewMode] = useState<ScheduleViewMode>('calendar');

  const { departments, fetchDepartments, createDepartment, updateDepartment, deleteDepartment } =
    useDepartments();
  const { shiftTypes, fetchShiftTypes, createShiftType, updateShiftType, deleteShiftType } =
    useShiftTypes(selectedDepartment?.id ?? null);
  const { employees, fetchEmployees, createEmployee, updateEmployee, deleteEmployee } = useEmployees(
    selectedDepartment?.id ?? null
  );
  const { schedule, fetchWeekSchedule, createScheduleEntry, deleteScheduleEntry } = useWeekSchedule(
    selectedDepartment?.id ?? null
  );

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  useEffect(() => {
    if (selectedDepartment) {
      fetchShiftTypes();
      fetchEmployees();
    }
  }, [selectedDepartment, fetchShiftTypes, fetchEmployees]);

  useEffect(() => {
    if (selectedDepartment) {
      const startDate = format(weekStart, 'yyyy-MM-dd');
      const endDate = format(weekEnd, 'yyyy-MM-dd');
      fetchWeekSchedule(startDate, endDate);
    }
  }, [selectedDepartment, weekStart, weekEnd, fetchWeekSchedule]);

  const handlePrevWeek = useCallback(() => {
    setCurrentWeek((prev) => subWeeks(prev, 1));
  }, []);

  const handleNextWeek = useCallback(() => {
    setCurrentWeek((prev) => addWeeks(prev, 1));
  }, []);

  const handleToday = useCallback(() => {
    setCurrentWeek(new Date());
  }, []);

  const refreshSchedule = useCallback(() => {
    if (selectedDepartment) {
      const startDate = format(weekStart, 'yyyy-MM-dd');
      const endDate = format(weekEnd, 'yyyy-MM-dd');
      fetchWeekSchedule(startDate, endDate);
    }
  }, [selectedDepartment, weekStart, weekEnd, fetchWeekSchedule]);

  const weekNumber = format(currentWeek, 'w', { locale: de });

  const handleSeedDemoData = useCallback(async () => {
    await window.api.seedDemoData();
    await fetchDepartments();
    setSelectedDepartment(null);
  }, [fetchDepartments]);

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-slate-900">
      {/* Sidebar */}
      <Sidebar
        departments={departments}
        selectedDepartment={selectedDepartment}
        onSelectDepartment={setSelectedDepartment}
        onCreateDepartment={createDepartment}
        onUpdateDepartment={updateDepartment}
        onDeleteDepartment={deleteDepartment}
        currentView={view}
        onViewChange={setView}
        onSeedDemoData={handleSeedDemoData}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-6 py-4 drag-region">
          <div className="flex items-center justify-between no-drag">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {selectedDepartment?.name ?? 'Abteilung wählen'}
              </h1>
              {selectedDepartment && view === 'schedule' && (
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  KW {weekNumber} · {format(weekStart, 'd. MMM', { locale: de })} -{' '}
                  {format(weekEnd, 'd. MMM yyyy', { locale: de })}
                </p>
              )}
            </div>

            {selectedDepartment && view === 'schedule' && (
              <div className="flex items-center gap-4">
                {/* View Mode Toggle */}
                <div className="flex rounded-lg bg-gray-100 dark:bg-slate-700 p-1">
                  <button
                    onClick={() => setScheduleViewMode('calendar')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-1.5 ${
                      scheduleViewMode === 'calendar'
                        ? 'bg-white dark:bg-slate-600 text-gray-900 dark:text-white shadow-sm'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Kalender
                  </button>
                  <button
                    onClick={() => setScheduleViewMode('table')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-1.5 ${
                      scheduleViewMode === 'table'
                        ? 'bg-white dark:bg-slate-600 text-gray-900 dark:text-white shadow-sm'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Bearbeiten
                  </button>
                </div>

                {/* Week Navigation */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrevWeek}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors text-gray-700 dark:text-slate-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={handleToday}
                    className="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    Heute
                  </button>
                  <button
                    onClick={handleNextWeek}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors text-gray-700 dark:text-slate-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-auto p-6">
          {!selectedDepartment ? (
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
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
                <h3 className="text-lg font-medium text-gray-500 dark:text-slate-400">Keine Abteilung ausgewählt</h3>
                <p className="text-sm text-gray-400 dark:text-slate-500">Wählen Sie eine Abteilung aus der Seitenleiste</p>
              </div>
            </div>
          ) : view === 'schedule' ? (
            scheduleViewMode === 'calendar' ? (
              <TimelineCalendar
                schedule={schedule}
                shiftTypes={shiftTypes}
                weekStart={weekStart}
                weekEnd={weekEnd}
              />
            ) : (
              <WeekSchedule
                schedule={schedule}
                shiftTypes={shiftTypes}
                weekStart={weekStart}
                weekEnd={weekEnd}
                onCreateEntry={createScheduleEntry}
                onDeleteEntry={deleteScheduleEntry}
                onRefresh={refreshSchedule}
              />
            )
          ) : view === 'employees' ? (
            <EmployeeManager
              employees={employees}
              onCreateEmployee={createEmployee}
              onUpdateEmployee={updateEmployee}
              onDeleteEmployee={deleteEmployee}
            />
          ) : view === 'shifts' ? (
            <ShiftTypeManager
              shiftTypes={shiftTypes}
              onCreateShiftType={createShiftType}
              onUpdateShiftType={updateShiftType}
              onDeleteShiftType={deleteShiftType}
            />
          ) : view === 'print' ? (
            <PrintCalendar
              department={selectedDepartment}
              schedule={schedule}
              shiftTypes={shiftTypes}
              weekStart={weekStart}
              weekEnd={weekEnd}
              weekNumber={weekNumber}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default App;
