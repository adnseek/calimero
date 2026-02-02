"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerIpcHandlers = registerIpcHandlers;
const electron_1 = require("electron");
const db = __importStar(require("./database"));
function registerIpcHandlers() {
    // Departments
    electron_1.ipcMain.handle('db:getDepartments', () => {
        return db.getDepartments();
    });
    electron_1.ipcMain.handle('db:createDepartment', (_, name, color) => {
        return db.createDepartment(name, color);
    });
    electron_1.ipcMain.handle('db:updateDepartment', (_, id, name, color) => {
        return db.updateDepartment(id, name, color);
    });
    electron_1.ipcMain.handle('db:deleteDepartment', (_, id) => {
        return db.deleteDepartment(id);
    });
    // Shift Types
    electron_1.ipcMain.handle('db:getShiftTypes', (_, departmentId) => {
        return db.getShiftTypes(departmentId);
    });
    electron_1.ipcMain.handle('db:createShiftType', (_, departmentId, name, startTime, endTime, color) => {
        return db.createShiftType(departmentId, name, startTime, endTime, color);
    });
    electron_1.ipcMain.handle('db:updateShiftType', (_, id, name, startTime, endTime, color) => {
        return db.updateShiftType(id, name, startTime, endTime, color);
    });
    electron_1.ipcMain.handle('db:deleteShiftType', (_, id) => {
        return db.deleteShiftType(id);
    });
    // Employees
    electron_1.ipcMain.handle('db:getEmployees', (_, departmentId) => {
        return db.getEmployees(departmentId);
    });
    electron_1.ipcMain.handle('db:createEmployee', (_, departmentId, firstName, lastName, role, adUsername) => {
        return db.createEmployee(departmentId, firstName, lastName, role, adUsername);
    });
    electron_1.ipcMain.handle('db:updateEmployee', (_, id, firstName, lastName, role, adUsername, active) => {
        return db.updateEmployee(id, firstName, lastName, role, adUsername, active);
    });
    electron_1.ipcMain.handle('db:deleteEmployee', (_, id) => {
        return db.deleteEmployee(id);
    });
    // Schedule Entries
    electron_1.ipcMain.handle('db:getScheduleEntries', (_, employeeId, startDate, endDate) => {
        return db.getScheduleEntries(employeeId, startDate, endDate);
    });
    electron_1.ipcMain.handle('db:createScheduleEntry', (_, employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note) => {
        return db.createScheduleEntry(employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note);
    });
    electron_1.ipcMain.handle('db:updateScheduleEntry', (_, id, shiftTypeId, customStart, customEnd, absenceType, note) => {
        return db.updateScheduleEntry(id, shiftTypeId, customStart, customEnd, absenceType, note);
    });
    electron_1.ipcMain.handle('db:deleteScheduleEntry', (_, id) => {
        return db.deleteScheduleEntry(id);
    });
    // Week Schedule
    electron_1.ipcMain.handle('db:getWeekSchedule', (_, departmentId, startDate, endDate) => {
        return db.getWeekSchedule(departmentId, startDate, endDate);
    });
    // Seed Demo Data
    electron_1.ipcMain.handle('db:seedDemoData', () => {
        return db.seedDemoData();
    });
    // Debug: Check employees per shift
    electron_1.ipcMain.handle('db:debugEmployeesPerShift', (_, departmentId, date) => {
        return db.debugEmployeesPerShift(departmentId, date);
    });
}
