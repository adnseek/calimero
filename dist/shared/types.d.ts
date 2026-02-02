export interface Department {
    id: number;
    name: string;
    color: string;
    created_at: string;
}
export interface ShiftType {
    id: number;
    department_id: number;
    name: string;
    start_time: string;
    end_time: string;
    color: string;
}
export interface Employee {
    id: number;
    department_id: number;
    first_name: string;
    last_name: string;
    role: string | null;
    ad_username: string | null;
    active: number;
}
export type AbsenceType = 'krank' | 'urlaub' | 'frei' | 'fortbildung' | null;
export interface ScheduleEntry {
    id: number;
    employee_id: number;
    date: string;
    shift_type_id: number | null;
    custom_start: string | null;
    custom_end: string | null;
    absence_type: AbsenceType;
    note: string | null;
}
export interface ScheduleEntryWithDetails extends ScheduleEntry {
    shift_type?: ShiftType;
    employee?: Employee;
}
export type IpcChannels = 'db:getDepartments' | 'db:createDepartment' | 'db:updateDepartment' | 'db:deleteDepartment' | 'db:getShiftTypes' | 'db:createShiftType' | 'db:updateShiftType' | 'db:deleteShiftType' | 'db:getEmployees' | 'db:createEmployee' | 'db:updateEmployee' | 'db:deleteEmployee' | 'db:getScheduleEntries' | 'db:createScheduleEntry' | 'db:updateScheduleEntry' | 'db:deleteScheduleEntry' | 'db:getWeekSchedule';
export interface WeekScheduleQuery {
    departmentId: number;
    startDate: string;
    endDate: string;
}
export interface WeekScheduleRow {
    employee: Employee;
    entries: {
        [date: string]: ScheduleEntryWithDetails | null;
    };
}
