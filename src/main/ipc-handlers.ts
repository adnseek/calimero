import { ipcMain } from 'electron';
import * as db from './database';
import type { AbsenceType } from '../shared/types';

export function registerIpcHandlers(): void {
  // Departments
  ipcMain.handle('db:getDepartments', () => {
    return db.getDepartments();
  });

  ipcMain.handle('db:createDepartment', (_, name: string, color: string) => {
    return db.createDepartment(name, color);
  });

  ipcMain.handle('db:updateDepartment', (_, id: number, name: string, color: string) => {
    return db.updateDepartment(id, name, color);
  });

  ipcMain.handle('db:deleteDepartment', (_, id: number) => {
    return db.deleteDepartment(id);
  });

  // Shift Types
  ipcMain.handle('db:getShiftTypes', (_, departmentId: number) => {
    return db.getShiftTypes(departmentId);
  });

  ipcMain.handle(
    'db:createShiftType',
    (_, departmentId: number, name: string, startTime: string, endTime: string, color: string) => {
      return db.createShiftType(departmentId, name, startTime, endTime, color);
    }
  );

  ipcMain.handle('db:updateShiftType', (_, id: number, name: string, startTime: string, endTime: string, color: string) => {
    return db.updateShiftType(id, name, startTime, endTime, color);
  });

  ipcMain.handle('db:deleteShiftType', (_, id: number) => {
    return db.deleteShiftType(id);
  });

  // Employees
  ipcMain.handle('db:getEmployees', (_, departmentId: number) => {
    return db.getEmployees(departmentId);
  });

  ipcMain.handle(
    'db:createEmployee',
    (_, departmentId: number, firstName: string, lastName: string, role: string | null, adUsername: string | null) => {
      return db.createEmployee(departmentId, firstName, lastName, role, adUsername);
    }
  );

  ipcMain.handle(
    'db:updateEmployee',
    (_, id: number, firstName: string, lastName: string, role: string | null, adUsername: string | null, active: number) => {
      return db.updateEmployee(id, firstName, lastName, role, adUsername, active);
    }
  );

  ipcMain.handle('db:deleteEmployee', (_, id: number) => {
    return db.deleteEmployee(id);
  });

  // Schedule Entries
  ipcMain.handle('db:getScheduleEntries', (_, employeeId: number, startDate: string, endDate: string) => {
    return db.getScheduleEntries(employeeId, startDate, endDate);
  });

  ipcMain.handle(
    'db:createScheduleEntry',
    (
      _,
      employeeId: number,
      date: string,
      shiftTypeId: number | null,
      customStart: string | null,
      customEnd: string | null,
      absenceType: AbsenceType,
      note: string | null
    ) => {
      return db.createScheduleEntry(employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note);
    }
  );

  ipcMain.handle(
    'db:updateScheduleEntry',
    (_, id: number, shiftTypeId: number | null, customStart: string | null, customEnd: string | null, absenceType: AbsenceType, note: string | null) => {
      return db.updateScheduleEntry(id, shiftTypeId, customStart, customEnd, absenceType, note);
    }
  );

  ipcMain.handle('db:deleteScheduleEntry', (_, id: number) => {
    return db.deleteScheduleEntry(id);
  });

  // Week Schedule
  ipcMain.handle('db:getWeekSchedule', (_, departmentId: number, startDate: string, endDate: string) => {
    return db.getWeekSchedule(departmentId, startDate, endDate);
  });

  // Seed Demo Data
  ipcMain.handle('db:seedDemoData', () => {
    return db.seedDemoData();
  });

  // Debug: Check employees per shift
  ipcMain.handle('db:debugEmployeesPerShift', (_, departmentId: number, date: string) => {
    return db.debugEmployeesPerShift(departmentId, date);
  });
}
