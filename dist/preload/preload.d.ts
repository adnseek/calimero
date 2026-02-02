import type { Department, ShiftType, Employee, ScheduleEntry, WeekScheduleRow, AbsenceType } from '../shared/types';
declare const api: {
    getDepartments: () => Promise<Department[]>;
    createDepartment: (name: string, color: string) => Promise<Department>;
    updateDepartment: (id: number, name: string, color: string) => Promise<Department>;
    deleteDepartment: (id: number) => Promise<void>;
    getShiftTypes: (departmentId: number) => Promise<ShiftType[]>;
    createShiftType: (departmentId: number, name: string, startTime: string, endTime: string, color: string) => Promise<ShiftType>;
    updateShiftType: (id: number, name: string, startTime: string, endTime: string, color: string) => Promise<ShiftType>;
    deleteShiftType: (id: number) => Promise<void>;
    getEmployees: (departmentId: number) => Promise<Employee[]>;
    createEmployee: (departmentId: number, firstName: string, lastName: string, role: string | null, adUsername: string | null) => Promise<Employee>;
    updateEmployee: (id: number, firstName: string, lastName: string, role: string | null, adUsername: string | null, active: number) => Promise<Employee>;
    deleteEmployee: (id: number) => Promise<void>;
    getScheduleEntries: (employeeId: number, startDate: string, endDate: string) => Promise<ScheduleEntry[]>;
    createScheduleEntry: (employeeId: number, date: string, shiftTypeId: number | null, customStart: string | null, customEnd: string | null, absenceType: AbsenceType, note: string | null) => Promise<ScheduleEntry>;
    updateScheduleEntry: (id: number, shiftTypeId: number | null, customStart: string | null, customEnd: string | null, absenceType: AbsenceType, note: string | null) => Promise<ScheduleEntry>;
    deleteScheduleEntry: (id: number) => Promise<void>;
    getWeekSchedule: (departmentId: number, startDate: string, endDate: string) => Promise<WeekScheduleRow[]>;
    seedDemoData: () => Promise<{
        departments: number;
        employees: number;
        entries: number;
    }>;
};
declare global {
    interface Window {
        api: typeof api;
    }
}
export {};
