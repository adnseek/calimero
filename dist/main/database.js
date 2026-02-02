"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabase = initDatabase;
exports.getDepartments = getDepartments;
exports.createDepartment = createDepartment;
exports.updateDepartment = updateDepartment;
exports.deleteDepartment = deleteDepartment;
exports.getShiftTypes = getShiftTypes;
exports.createShiftType = createShiftType;
exports.updateShiftType = updateShiftType;
exports.deleteShiftType = deleteShiftType;
exports.getEmployees = getEmployees;
exports.createEmployee = createEmployee;
exports.updateEmployee = updateEmployee;
exports.deleteEmployee = deleteEmployee;
exports.getScheduleEntries = getScheduleEntries;
exports.createScheduleEntry = createScheduleEntry;
exports.updateScheduleEntry = updateScheduleEntry;
exports.deleteScheduleEntry = deleteScheduleEntry;
exports.getWeekSchedule = getWeekSchedule;
exports.getDatabase = getDatabase;
exports.debugEmployeesPerShift = debugEmployeesPerShift;
exports.seedDemoData = seedDemoData;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
const electron_1 = require("electron");
let db;
function initDatabase() {
    const userDataPath = electron_1.app.getPath('userData');
    const dbPath = path_1.default.join(userDataPath, 'dienstplan.db');
    db = new better_sqlite3_1.default(dbPath);
    db.pragma('journal_mode = WAL');
    createTables();
    seedDefaultData();
}
function createTables() {
    db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#3B82F6',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS shift_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department_id INTEGER,
      name TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      color TEXT DEFAULT '#10B981',
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department_id INTEGER NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      role TEXT,
      ad_username TEXT,
      active INTEGER DEFAULT 1,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS schedule_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      shift_type_id INTEGER,
      custom_start TEXT,
      custom_end TEXT,
      absence_type TEXT,
      note TEXT,
      FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
      FOREIGN KEY (shift_type_id) REFERENCES shift_types(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_schedule_date ON schedule_entries(date);
    CREATE INDEX IF NOT EXISTS idx_schedule_employee ON schedule_entries(employee_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_schedule_unique ON schedule_entries(employee_id, date);
  `);
    // Migration: Add absence_type column if not exists
    try {
        db.exec('ALTER TABLE schedule_entries ADD COLUMN absence_type TEXT');
    }
    catch {
        // Column already exists
    }
}
function seedDefaultData() {
    const deptCount = db.prepare('SELECT COUNT(*) as count FROM departments').get();
    if (deptCount.count > 0)
        return;
    // Create department
    const insertDept = db.prepare('INSERT INTO departments (name, color) VALUES (?, ?)');
    const deptResult = insertDept.run('Intensivstation', '#EF4444');
    const deptId = deptResult.lastInsertRowid;
    // Create shift types
    const insertShift = db.prepare('INSERT INTO shift_types (department_id, name, start_time, end_time, color) VALUES (?, ?, ?, ?, ?)');
    const fruehResult = insertShift.run(deptId, 'Früh', '06:00', '14:00', '#22C55E');
    const spaetResult = insertShift.run(deptId, 'Spät', '14:00', '22:00', '#F59E0B');
    const nachtResult = insertShift.run(deptId, 'Nacht', '22:00', '06:00', '#6366F1');
    const fruehId = fruehResult.lastInsertRowid;
    const spaetId = spaetResult.lastInsertRowid;
    const nachtId = nachtResult.lastInsertRowid;
    // Create employees
    const insertEmployee = db.prepare('INSERT INTO employees (department_id, first_name, last_name, role) VALUES (?, ?, ?, ?)');
    const emp1 = insertEmployee.run(deptId, 'Anna', 'Müller', 'Stationsleitung').lastInsertRowid;
    const emp2 = insertEmployee.run(deptId, 'Thomas', 'Schmidt', 'Fachpfleger').lastInsertRowid;
    const emp3 = insertEmployee.run(deptId, 'Sarah', 'Weber', 'Pflegefachkraft').lastInsertRowid;
    const emp4 = insertEmployee.run(deptId, 'Michael', 'Fischer', 'Pflegefachkraft').lastInsertRowid;
    const emp5 = insertEmployee.run(deptId, 'Lisa', 'Wagner', 'Auszubildende').lastInsertRowid;
    const emp6 = insertEmployee.run(deptId, 'Peter', 'Becker', 'Fachpfleger').lastInsertRowid;
    const emp7 = insertEmployee.run(deptId, 'Julia', 'Hoffmann', 'Pflegefachkraft').lastInsertRowid;
    const emp8 = insertEmployee.run(deptId, 'Stefan', 'Schulz', 'Pflegefachkraft').lastInsertRowid;
    // Create schedule entries for current week
    const insertEntry = db.prepare('INSERT INTO schedule_entries (employee_id, date, shift_type_id, absence_type) VALUES (?, ?, ?, ?)');
    // Get current week dates
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - today.getDay() + 1);
    const getDateStr = (offset) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + offset);
        return d.toISOString().split('T')[0];
    };
    // Anna Müller - Stationsleitung (Früh Mo-Fr)
    insertEntry.run(emp1, getDateStr(0), fruehId, null); // Mo
    insertEntry.run(emp1, getDateStr(1), fruehId, null); // Di
    insertEntry.run(emp1, getDateStr(2), fruehId, null); // Mi
    insertEntry.run(emp1, getDateStr(3), fruehId, null); // Do
    insertEntry.run(emp1, getDateStr(4), fruehId, null); // Fr
    // Thomas Schmidt - Früh/Spät Wechsel
    insertEntry.run(emp2, getDateStr(0), fruehId, null); // Mo
    insertEntry.run(emp2, getDateStr(1), fruehId, null); // Di
    insertEntry.run(emp2, getDateStr(2), spaetId, null); // Mi
    insertEntry.run(emp2, getDateStr(3), spaetId, null); // Do
    insertEntry.run(emp2, getDateStr(4), spaetId, null); // Fr
    insertEntry.run(emp2, getDateStr(5), fruehId, null); // Sa
    // Sarah Weber - Spätschicht
    insertEntry.run(emp3, getDateStr(0), spaetId, null); // Mo
    insertEntry.run(emp3, getDateStr(1), spaetId, null); // Di
    insertEntry.run(emp3, getDateStr(2), spaetId, null); // Mi
    insertEntry.run(emp3, getDateStr(4), spaetId, null); // Fr
    insertEntry.run(emp3, getDateStr(5), spaetId, null); // Sa
    // Michael Fischer - Nachtschicht
    insertEntry.run(emp4, getDateStr(0), nachtId, null); // Mo
    insertEntry.run(emp4, getDateStr(1), nachtId, null); // Di
    insertEntry.run(emp4, getDateStr(2), nachtId, null); // Mi
    insertEntry.run(emp4, getDateStr(3), nachtId, null); // Do
    // Lisa Wagner - Auszubildende (Früh mit Frei)
    insertEntry.run(emp5, getDateStr(0), fruehId, null); // Mo
    insertEntry.run(emp5, getDateStr(1), fruehId, null); // Di
    insertEntry.run(emp5, getDateStr(3), fruehId, null); // Do
    insertEntry.run(emp5, getDateStr(4), fruehId, null); // Fr
    // Peter Becker - Krank
    insertEntry.run(emp6, getDateStr(0), null, 'krank'); // Mo
    insertEntry.run(emp6, getDateStr(1), null, 'krank'); // Di
    insertEntry.run(emp6, getDateStr(2), null, 'krank'); // Mi
    insertEntry.run(emp6, getDateStr(3), spaetId, null); // Do
    insertEntry.run(emp6, getDateStr(4), spaetId, null); // Fr
    // Julia Hoffmann - Urlaub
    insertEntry.run(emp7, getDateStr(0), null, 'urlaub'); // Mo
    insertEntry.run(emp7, getDateStr(1), null, 'urlaub'); // Di
    insertEntry.run(emp7, getDateStr(2), null, 'urlaub'); // Mi
    insertEntry.run(emp7, getDateStr(3), null, 'urlaub'); // Do
    insertEntry.run(emp7, getDateStr(4), null, 'urlaub'); // Fr
    // Stefan Schulz - Nacht Wochenende
    insertEntry.run(emp8, getDateStr(3), nachtId, null); // Do
    insertEntry.run(emp8, getDateStr(4), nachtId, null); // Fr
    insertEntry.run(emp8, getDateStr(5), nachtId, null); // Sa
    insertEntry.run(emp8, getDateStr(6), nachtId, null); // So
}
// Department CRUD
function getDepartments() {
    return db.prepare('SELECT * FROM departments ORDER BY name').all();
}
function createDepartment(name, color) {
    const result = db.prepare('INSERT INTO departments (name, color) VALUES (?, ?)').run(name, color);
    return db.prepare('SELECT * FROM departments WHERE id = ?').get(result.lastInsertRowid);
}
function updateDepartment(id, name, color) {
    db.prepare('UPDATE departments SET name = ?, color = ? WHERE id = ?').run(name, color, id);
    return db.prepare('SELECT * FROM departments WHERE id = ?').get(id);
}
function deleteDepartment(id) {
    db.prepare('DELETE FROM departments WHERE id = ?').run(id);
}
// ShiftType CRUD
function getShiftTypes(departmentId) {
    return db
        .prepare('SELECT * FROM shift_types WHERE department_id = ? ORDER BY start_time')
        .all(departmentId);
}
function createShiftType(departmentId, name, startTime, endTime, color) {
    const result = db
        .prepare('INSERT INTO shift_types (department_id, name, start_time, end_time, color) VALUES (?, ?, ?, ?, ?)')
        .run(departmentId, name, startTime, endTime, color);
    return db.prepare('SELECT * FROM shift_types WHERE id = ?').get(result.lastInsertRowid);
}
function updateShiftType(id, name, startTime, endTime, color) {
    db.prepare('UPDATE shift_types SET name = ?, start_time = ?, end_time = ?, color = ? WHERE id = ?').run(name, startTime, endTime, color, id);
    return db.prepare('SELECT * FROM shift_types WHERE id = ?').get(id);
}
function deleteShiftType(id) {
    db.prepare('DELETE FROM shift_types WHERE id = ?').run(id);
}
// Employee CRUD
function getEmployees(departmentId) {
    return db
        .prepare('SELECT * FROM employees WHERE department_id = ? AND active = 1 ORDER BY last_name, first_name')
        .all(departmentId);
}
function createEmployee(departmentId, firstName, lastName, role, adUsername) {
    const result = db
        .prepare('INSERT INTO employees (department_id, first_name, last_name, role, ad_username) VALUES (?, ?, ?, ?, ?)')
        .run(departmentId, firstName, lastName, role, adUsername);
    return db.prepare('SELECT * FROM employees WHERE id = ?').get(result.lastInsertRowid);
}
function updateEmployee(id, firstName, lastName, role, adUsername, active) {
    db.prepare('UPDATE employees SET first_name = ?, last_name = ?, role = ?, ad_username = ?, active = ? WHERE id = ?').run(firstName, lastName, role, adUsername, active, id);
    return db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
}
function deleteEmployee(id) {
    db.prepare('UPDATE employees SET active = 0 WHERE id = ?').run(id);
}
// Schedule Entry CRUD
function getScheduleEntries(employeeId, startDate, endDate) {
    return db
        .prepare('SELECT * FROM schedule_entries WHERE employee_id = ? AND date BETWEEN ? AND ? ORDER BY date')
        .all(employeeId, startDate, endDate);
}
function createScheduleEntry(employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note) {
    // Delete existing entry if any (upsert behavior)
    db.prepare('DELETE FROM schedule_entries WHERE employee_id = ? AND date = ?').run(employeeId, date);
    const result = db
        .prepare('INSERT INTO schedule_entries (employee_id, date, shift_type_id, custom_start, custom_end, absence_type, note) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note);
    return db.prepare('SELECT * FROM schedule_entries WHERE id = ?').get(result.lastInsertRowid);
}
function updateScheduleEntry(id, shiftTypeId, customStart, customEnd, absenceType, note) {
    db.prepare('UPDATE schedule_entries SET shift_type_id = ?, custom_start = ?, custom_end = ?, absence_type = ?, note = ? WHERE id = ?').run(shiftTypeId, customStart, customEnd, absenceType, note, id);
    return db.prepare('SELECT * FROM schedule_entries WHERE id = ?').get(id);
}
function deleteScheduleEntry(id) {
    db.prepare('DELETE FROM schedule_entries WHERE id = ?').run(id);
}
// Week Schedule Query
function getWeekSchedule(departmentId, startDate, endDate) {
    const employees = getEmployees(departmentId);
    const shiftTypes = getShiftTypes(departmentId);
    const shiftTypeMap = new Map(shiftTypes.map((st) => [st.id, st]));
    const entries = db
        .prepare(`
      SELECT se.* FROM schedule_entries se
      JOIN employees e ON se.employee_id = e.id
      WHERE e.department_id = ? AND se.date BETWEEN ? AND ?
    `)
        .all(departmentId, startDate, endDate);
    const entryMap = new Map();
    for (const entry of entries) {
        const key = `${entry.employee_id}-${entry.date}`;
        const entryWithDetails = {
            ...entry,
            shift_type: entry.shift_type_id ? shiftTypeMap.get(entry.shift_type_id) : undefined,
        };
        entryMap.set(key, entryWithDetails);
    }
    // Generate date range
    const dates = [];
    const current = new Date(startDate);
    const end = new Date(endDate);
    while (current <= end) {
        dates.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
    }
    return employees.map((employee) => {
        const entriesForEmployee = {};
        for (const date of dates) {
            const key = `${employee.id}-${date}`;
            entriesForEmployee[date] = entryMap.get(key) || null;
        }
        return {
            employee,
            entries: entriesForEmployee,
        };
    });
}
function getDatabase() {
    return db;
}
function debugEmployeesPerShift(departmentId, date) {
    const result = db.prepare(`
    SELECT 
      st.name as shift_name,
      COUNT(se.id) as employee_count,
      GROUP_CONCAT(e.first_name || ' ' || e.last_name) as employees
    FROM schedule_entries se
    JOIN employees e ON se.employee_id = e.id
    JOIN shift_types st ON se.shift_type_id = st.id
    WHERE e.department_id = ? 
      AND se.date = ?
      AND se.shift_type_id IS NOT NULL
    GROUP BY st.id, st.name
  `).all(departmentId, date);
    console.log(`\n=== Debug: Employees per shift for department ${departmentId} on ${date} ===`);
    console.log(result);
    console.log('===\n');
    return result;
}
// Seed function for demo data
function seedDemoData() {
    // Clear all data first
    db.prepare('DELETE FROM schedule_entries').run();
    db.prepare('DELETE FROM employees').run();
    db.prepare('DELETE FROM shift_types').run();
    db.prepare('DELETE FROM departments').run();
    const absenceTypes = ['krank', 'urlaub', 'frei', 'fortbildung'];
    // Helper: Get monday of current week
    function getMonday() {
        const today = new Date();
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(today);
        monday.setDate(diff);
        monday.setHours(0, 0, 0, 0);
        return monday;
    }
    // Helper: Format date as YYYY-MM-DD
    function formatDate(date) {
        return date.toISOString().split('T')[0];
    }
    // Prepared statements
    const insertDept = db.prepare('INSERT INTO departments (name, color) VALUES (?, ?)');
    const insertShift = db.prepare('INSERT INTO shift_types (department_id, name, start_time, end_time, color) VALUES (?, ?, ?, ?, ?)');
    const insertEmployee = db.prepare('INSERT INTO employees (department_id, first_name, last_name, role) VALUES (?, ?, ?, ?)');
    const insertEntry = db.prepare('INSERT INTO schedule_entries (employee_id, date, shift_type_id, absence_type) VALUES (?, ?, ?, ?)');
    // ============ DEPARTMENT 1: ITS A ============
    // 21 Mitarbeiter total: 7 pro Schicht × 3 Schichten
    // Mit 2 freien Tagen pro Woche: 7 × 5/7 ≈ 5-6 MA pro Schicht pro Tag
    const deptA = insertDept.run('ITS A', '#EF4444').lastInsertRowid;
    const fruehA = insertShift.run(deptA, 'Früh', '06:00', '14:00', '#22C55E').lastInsertRowid;
    const spaetA = insertShift.run(deptA, 'Spät', '14:00', '22:00', '#F59E0B').lastInsertRowid;
    const nachtA = insertShift.run(deptA, 'Nacht', '22:00', '06:00', '#6366F1').lastInsertRowid;
    // 21 Mitarbeiter: Index 0-6 Früh, 7-13 Spät, 14-20 Nacht
    const employeesA = [
        // Früh (7 MA)
        insertEmployee.run(deptA, 'Anna', 'Müller', 'Stationsleitung').lastInsertRowid,
        insertEmployee.run(deptA, 'Thomas', 'Schmidt', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptA, 'Sarah', 'Weber', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Michael', 'Fischer', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Lisa', 'Wagner', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Claudia', 'Schwarz', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Martin', 'Braun', 'Pflegefachkraft').lastInsertRowid,
        // Spät (7 MA)
        insertEmployee.run(deptA, 'Peter', 'Becker', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptA, 'Julia', 'Hoffmann', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Stefan', 'Schulz', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Maria', 'Koch', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Andreas', 'Richter', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Monika', 'Lange', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Patrick', 'Schmitt', 'Pflegefachkraft').lastInsertRowid,
        // Nacht (7 MA)
        insertEmployee.run(deptA, 'Christina', 'Klein', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptA, 'Markus', 'Wolf', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Sandra', 'Schröder', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Christian', 'Neumann', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Melanie', 'Schmid', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Jan', 'Maier', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptA, 'Kathrin', 'Köhler', 'Pflegefachkraft').lastInsertRowid,
    ];
    // ============ DEPARTMENT 2: ITS B ============
    const deptB = insertDept.run('ITS B', '#3B82F6').lastInsertRowid;
    const fruehB = insertShift.run(deptB, 'Früh', '06:00', '14:00', '#22C55E').lastInsertRowid;
    const spaetB = insertShift.run(deptB, 'Spät', '14:00', '22:00', '#F59E0B').lastInsertRowid;
    const nachtB = insertShift.run(deptB, 'Nacht', '22:00', '06:00', '#6366F1').lastInsertRowid;
    // 27 Mitarbeiter: Index 0-8 Früh, 9-17 Spät, 18-26 Nacht
    const employeesB = [
        // Früh (9 MA)
        insertEmployee.run(deptB, 'Kerstin', 'Walter', 'Stationsleitung').lastInsertRowid,
        insertEmployee.run(deptB, 'Matthias', 'Huber', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptB, 'Andrea', 'Kaiser', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Alexander', 'Peters', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Simone', 'Möller', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Philipp', 'Scholz', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Anja', 'Jung', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Benjamin', 'Keller', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Sonja', 'Berger', 'Pflegefachkraft').lastInsertRowid,
        // Spät (9 MA)
        insertEmployee.run(deptB, 'Marcel', 'Roth', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptB, 'Tanja', 'Haas', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Tim', 'Böhm', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Susanne', 'Lorenz', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Kevin', 'Simon', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Silke', 'Frank', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'René', 'Albrecht', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Manuela', 'Winter', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Jens', 'Ludwig', 'Pflegefachkraft').lastInsertRowid,
        // Nacht (9 MA)
        insertEmployee.run(deptB, 'Nadine', 'Schubert', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptB, 'Torsten', 'Engel', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Daniela', 'Horn', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Sven', 'Brandt', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Katja', 'Heinrich', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Holger', 'Arnold', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Britta', 'Fuchs', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Carsten', 'Schäfer', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptB, 'Iris', 'Günther', 'Pflegefachkraft').lastInsertRowid,
    ];
    // ============ DEPARTMENT 3: N1 ============
    const deptN = insertDept.run('N1', '#10B981').lastInsertRowid;
    const fruehN = insertShift.run(deptN, 'Früh', '06:00', '14:00', '#22C55E').lastInsertRowid;
    const spaetN = insertShift.run(deptN, 'Spät', '14:00', '22:00', '#F59E0B').lastInsertRowid;
    const nachtN = insertShift.run(deptN, 'Nacht', '22:00', '06:00', '#6366F1').lastInsertRowid;
    // 27 Mitarbeiter: Index 0-8 Früh, 9-17 Spät, 18-26 Nacht
    const employeesN = [
        // Früh (9 MA)
        insertEmployee.run(deptN, 'Gabi', 'Lindner', 'Stationsleitung').lastInsertRowid,
        insertEmployee.run(deptN, 'Ralf', 'Kühn', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptN, 'Beate', 'Pfeiffer', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Volker', 'Weiß', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Doris', 'Seidel', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Klaus', 'Otto', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Renate', 'Groß', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Werner', 'Hahn', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Ingrid', 'Kraus', 'Pflegefachkraft').lastInsertRowid,
        // Spät (9 MA)
        insertEmployee.run(deptN, 'Elke', 'Stein', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptN, 'Norbert', 'Jäger', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Ursula', 'Schreiber', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Bernd', 'Graf', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Hannelore', 'Dietrich', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Wolfgang', 'Kuhn', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Christa', 'Ziegler', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Gerhard', 'Busch', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Helga', 'Franke', 'Pflegefachkraft').lastInsertRowid,
        // Nacht (9 MA)
        insertEmployee.run(deptN, 'Erika', 'Kraft', 'Fachpfleger').lastInsertRowid,
        insertEmployee.run(deptN, 'Günter', 'Beck', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Margit', 'Wolff', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Hans', 'Barth', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Monika', 'Auer', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Karl', 'Krämer', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Ruth', 'Paul', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Horst', 'Bauer', 'Pflegefachkraft').lastInsertRowid,
        insertEmployee.run(deptN, 'Inge', 'Reuter', 'Pflegefachkraft').lastInsertRowid,
    ];
    // ============ GENERATE SCHEDULE ============
    // Jede Abteilung hat 20 MA die auf 3 Schichten verteilt werden
    // Pro Tag arbeitet jeder MA eine Schicht oder hat frei
    const departments = [
        { shifts: [fruehA, spaetA, nachtA], employees: employeesA },
        { shifts: [fruehB, spaetB, nachtB], employees: employeesB },
        { shifts: [fruehN, spaetN, nachtN], employees: employeesN },
    ];
    const monday = getMonday();
    const startDate = new Date(monday);
    startDate.setDate(startDate.getDate() - 14); // Start 2 weeks ago
    // Generate 4 weeks of schedule
    for (let dayOffset = 0; dayOffset < 28; dayOffset++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + dayOffset);
        const dateStr = formatDate(currentDate);
        departments.forEach(({ shifts, employees }) => {
            // 20 Mitarbeiter: 7 Früh, 7 Spät, 6 Nacht (oder einige frei)
            employees.forEach((empId, empIdx) => {
                // 2 freie Tage pro Woche pro Mitarbeiter
                const offDay1 = empIdx % 7;
                const offDay2 = (empIdx + 3) % 7;
                const dayOfWeek = dayOffset % 7;
                if (dayOfWeek === offDay1 || dayOfWeek === offDay2) {
                    return; // Frei
                }
                // 5% Krankheit/Urlaub
                if (Math.random() < 0.05) {
                    const absenceType = absenceTypes[Math.floor(Math.random() * absenceTypes.length)];
                    insertEntry.run(empId, dateStr, null, absenceType);
                    return;
                }
                // Schicht basierend auf Mitarbeiter-Index zuweisen
                // MA 0-6: Früh, MA 7-13: Spät, MA 14-20: Nacht
                let shiftId;
                if (empIdx < 7) {
                    shiftId = shifts[0]; // Früh
                }
                else if (empIdx < 14) {
                    shiftId = shifts[1]; // Spät
                }
                else {
                    shiftId = shifts[2]; // Nacht
                }
                insertEntry.run(empId, dateStr, shiftId, null);
            });
        });
    }
    return {
        departments: db.prepare('SELECT COUNT(*) as c FROM departments').get().c,
        employees: db.prepare('SELECT COUNT(*) as c FROM employees').get().c,
        entries: db.prepare('SELECT COUNT(*) as c FROM schedule_entries').get().c,
    };
}
