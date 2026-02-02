"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const api = {
    // Departments
    getDepartments: () => electron_1.ipcRenderer.invoke('db:getDepartments'),
    createDepartment: (name, color) => electron_1.ipcRenderer.invoke('db:createDepartment', name, color),
    updateDepartment: (id, name, color) => electron_1.ipcRenderer.invoke('db:updateDepartment', id, name, color),
    deleteDepartment: (id) => electron_1.ipcRenderer.invoke('db:deleteDepartment', id),
    // Shift Types
    getShiftTypes: (departmentId) => electron_1.ipcRenderer.invoke('db:getShiftTypes', departmentId),
    createShiftType: (departmentId, name, startTime, endTime, color) => electron_1.ipcRenderer.invoke('db:createShiftType', departmentId, name, startTime, endTime, color),
    updateShiftType: (id, name, startTime, endTime, color) => electron_1.ipcRenderer.invoke('db:updateShiftType', id, name, startTime, endTime, color),
    deleteShiftType: (id) => electron_1.ipcRenderer.invoke('db:deleteShiftType', id),
    // Employees
    getEmployees: (departmentId) => electron_1.ipcRenderer.invoke('db:getEmployees', departmentId),
    createEmployee: (departmentId, firstName, lastName, role, adUsername) => electron_1.ipcRenderer.invoke('db:createEmployee', departmentId, firstName, lastName, role, adUsername),
    updateEmployee: (id, firstName, lastName, role, adUsername, active) => electron_1.ipcRenderer.invoke('db:updateEmployee', id, firstName, lastName, role, adUsername, active),
    deleteEmployee: (id) => electron_1.ipcRenderer.invoke('db:deleteEmployee', id),
    // Schedule Entries
    getScheduleEntries: (employeeId, startDate, endDate) => electron_1.ipcRenderer.invoke('db:getScheduleEntries', employeeId, startDate, endDate),
    createScheduleEntry: (employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note) => electron_1.ipcRenderer.invoke('db:createScheduleEntry', employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note),
    updateScheduleEntry: (id, shiftTypeId, customStart, customEnd, absenceType, note) => electron_1.ipcRenderer.invoke('db:updateScheduleEntry', id, shiftTypeId, customStart, customEnd, absenceType, note),
    deleteScheduleEntry: (id) => electron_1.ipcRenderer.invoke('db:deleteScheduleEntry', id),
    // Week Schedule
    getWeekSchedule: (departmentId, startDate, endDate) => electron_1.ipcRenderer.invoke('db:getWeekSchedule', departmentId, startDate, endDate),
    // Seed Demo Data
    seedDemoData: () => electron_1.ipcRenderer.invoke('db:seedDemoData'),
};
electron_1.contextBridge.exposeInMainWorld('api', api);
