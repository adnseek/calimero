import { contextBridge, ipcRenderer } from 'electron';
import type {
  Department,
  ShiftType,
  Employee,
  ScheduleEntry,
  WeekScheduleRow,
  AbsenceType,
} from '../shared/types';

const api = {
  // Departments
  getDepartments: (): Promise<Department[]> => ipcRenderer.invoke('db:getDepartments'),

  createDepartment: (name: string, color: string): Promise<Department> =>
    ipcRenderer.invoke('db:createDepartment', name, color),

  updateDepartment: (id: number, name: string, color: string): Promise<Department> =>
    ipcRenderer.invoke('db:updateDepartment', id, name, color),

  deleteDepartment: (id: number): Promise<void> => ipcRenderer.invoke('db:deleteDepartment', id),

  // Shift Types
  getShiftTypes: (departmentId: number): Promise<ShiftType[]> =>
    ipcRenderer.invoke('db:getShiftTypes', departmentId),

  createShiftType: (
    departmentId: number,
    name: string,
    startTime: string,
    endTime: string,
    color: string
  ): Promise<ShiftType> =>
    ipcRenderer.invoke('db:createShiftType', departmentId, name, startTime, endTime, color),

  updateShiftType: (
    id: number,
    name: string,
    startTime: string,
    endTime: string,
    color: string
  ): Promise<ShiftType> => ipcRenderer.invoke('db:updateShiftType', id, name, startTime, endTime, color),

  deleteShiftType: (id: number): Promise<void> => ipcRenderer.invoke('db:deleteShiftType', id),

  // Employees
  getEmployees: (departmentId: number): Promise<Employee[]> =>
    ipcRenderer.invoke('db:getEmployees', departmentId),

  createEmployee: (
    departmentId: number,
    firstName: string,
    lastName: string,
    role: string | null,
    adUsername: string | null
  ): Promise<Employee> =>
    ipcRenderer.invoke('db:createEmployee', departmentId, firstName, lastName, role, adUsername),

  updateEmployee: (
    id: number,
    firstName: string,
    lastName: string,
    role: string | null,
    adUsername: string | null,
    active: number
  ): Promise<Employee> =>
    ipcRenderer.invoke('db:updateEmployee', id, firstName, lastName, role, adUsername, active),

  deleteEmployee: (id: number): Promise<void> => ipcRenderer.invoke('db:deleteEmployee', id),

  // Schedule Entries
  getScheduleEntries: (employeeId: number, startDate: string, endDate: string): Promise<ScheduleEntry[]> =>
    ipcRenderer.invoke('db:getScheduleEntries', employeeId, startDate, endDate),

  createScheduleEntry: (
    employeeId: number,
    date: string,
    shiftTypeId: number | null,
    customStart: string | null,
    customEnd: string | null,
    absenceType: AbsenceType,
    note: string | null
  ): Promise<ScheduleEntry> =>
    ipcRenderer.invoke('db:createScheduleEntry', employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note),

  updateScheduleEntry: (
    id: number,
    shiftTypeId: number | null,
    customStart: string | null,
    customEnd: string | null,
    absenceType: AbsenceType,
    note: string | null
  ): Promise<ScheduleEntry> =>
    ipcRenderer.invoke('db:updateScheduleEntry', id, shiftTypeId, customStart, customEnd, absenceType, note),

  deleteScheduleEntry: (id: number): Promise<void> => ipcRenderer.invoke('db:deleteScheduleEntry', id),

  // Week Schedule
  getWeekSchedule: (departmentId: number, startDate: string, endDate: string): Promise<WeekScheduleRow[]> =>
    ipcRenderer.invoke('db:getWeekSchedule', departmentId, startDate, endDate),

  // Seed Demo Data
  seedDemoData: (): Promise<{ departments: number; employees: number; entries: number }> =>
    ipcRenderer.invoke('db:seedDemoData'),
};

contextBridge.exposeInMainWorld('api', api);

declare global {
  interface Window {
    api: typeof api;
  }
}
