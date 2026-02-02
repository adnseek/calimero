import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import type {
  Department,
  ShiftType,
  Employee,
  ScheduleEntry,
  ScheduleEntryWithDetails,
  WeekScheduleRow,
  AbsenceType,
} from '../shared/types';

let db: Database.Database;

export function initDatabase(): void {
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'dienstplan.db');

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  createTables();
  seedDefaultData();
}

function createTables(): void {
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
  } catch {
    // Column already exists
  }
}

function seedDefaultData(): void {
  const deptCount = db.prepare('SELECT COUNT(*) as count FROM departments').get() as { count: number };
  if (deptCount.count > 0) return;

  // Create department
  const insertDept = db.prepare('INSERT INTO departments (name, color) VALUES (?, ?)');
  const deptResult = insertDept.run('Intensivstation', '#EF4444');
  const deptId = deptResult.lastInsertRowid as number;

  // Create shift types
  const insertShift = db.prepare(
    'INSERT INTO shift_types (department_id, name, start_time, end_time, color) VALUES (?, ?, ?, ?, ?)'
  );
  const fruehResult = insertShift.run(deptId, 'Früh', '06:00', '14:00', '#22C55E');
  const spaetResult = insertShift.run(deptId, 'Spät', '14:00', '22:00', '#F59E0B');
  const nachtResult = insertShift.run(deptId, 'Nacht', '22:00', '06:00', '#6366F1');

  const fruehId = fruehResult.lastInsertRowid as number;
  const spaetId = spaetResult.lastInsertRowid as number;
  const nachtId = nachtResult.lastInsertRowid as number;

  // Create employees
  const insertEmployee = db.prepare(
    'INSERT INTO employees (department_id, first_name, last_name, role) VALUES (?, ?, ?, ?)'
  );
  const emp1 = insertEmployee.run(deptId, 'Anna', 'Müller', 'Stationsleitung').lastInsertRowid as number;
  const emp2 = insertEmployee.run(deptId, 'Thomas', 'Schmidt', 'Fachpfleger').lastInsertRowid as number;
  const emp3 = insertEmployee.run(deptId, 'Sarah', 'Weber', 'Pflegefachkraft').lastInsertRowid as number;
  const emp4 = insertEmployee.run(deptId, 'Michael', 'Fischer', 'Pflegefachkraft').lastInsertRowid as number;
  const emp5 = insertEmployee.run(deptId, 'Lisa', 'Wagner', 'Auszubildende').lastInsertRowid as number;
  const emp6 = insertEmployee.run(deptId, 'Peter', 'Becker', 'Fachpfleger').lastInsertRowid as number;
  const emp7 = insertEmployee.run(deptId, 'Julia', 'Hoffmann', 'Pflegefachkraft').lastInsertRowid as number;
  const emp8 = insertEmployee.run(deptId, 'Stefan', 'Schulz', 'Pflegefachkraft').lastInsertRowid as number;

  // Create schedule entries for current week
  const insertEntry = db.prepare(
    'INSERT INTO schedule_entries (employee_id, date, shift_type_id, absence_type) VALUES (?, ?, ?, ?)'
  );

  // Get current week dates
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - today.getDay() + 1);

  const getDateStr = (offset: number) => {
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
export function getDepartments(): Department[] {
  return db.prepare('SELECT * FROM departments ORDER BY name').all() as Department[];
}

export function createDepartment(name: string, color: string): Department {
  const result = db.prepare('INSERT INTO departments (name, color) VALUES (?, ?)').run(name, color);
  return db.prepare('SELECT * FROM departments WHERE id = ?').get(result.lastInsertRowid) as Department;
}

export function updateDepartment(id: number, name: string, color: string): Department {
  db.prepare('UPDATE departments SET name = ?, color = ? WHERE id = ?').run(name, color, id);
  return db.prepare('SELECT * FROM departments WHERE id = ?').get(id) as Department;
}

export function deleteDepartment(id: number): void {
  db.prepare('DELETE FROM departments WHERE id = ?').run(id);
}

// ShiftType CRUD
export function getShiftTypes(departmentId: number): ShiftType[] {
  return db
    .prepare('SELECT * FROM shift_types WHERE department_id = ? ORDER BY start_time')
    .all(departmentId) as ShiftType[];
}

export function createShiftType(
  departmentId: number,
  name: string,
  startTime: string,
  endTime: string,
  color: string
): ShiftType {
  const result = db
    .prepare('INSERT INTO shift_types (department_id, name, start_time, end_time, color) VALUES (?, ?, ?, ?, ?)')
    .run(departmentId, name, startTime, endTime, color);
  return db.prepare('SELECT * FROM shift_types WHERE id = ?').get(result.lastInsertRowid) as ShiftType;
}

export function updateShiftType(
  id: number,
  name: string,
  startTime: string,
  endTime: string,
  color: string
): ShiftType {
  db.prepare('UPDATE shift_types SET name = ?, start_time = ?, end_time = ?, color = ? WHERE id = ?').run(
    name,
    startTime,
    endTime,
    color,
    id
  );
  return db.prepare('SELECT * FROM shift_types WHERE id = ?').get(id) as ShiftType;
}

export function deleteShiftType(id: number): void {
  db.prepare('DELETE FROM shift_types WHERE id = ?').run(id);
}

// Employee CRUD
export function getEmployees(departmentId: number): Employee[] {
  return db
    .prepare('SELECT * FROM employees WHERE department_id = ? AND active = 1 ORDER BY last_name, first_name')
    .all(departmentId) as Employee[];
}

export function createEmployee(
  departmentId: number,
  firstName: string,
  lastName: string,
  role: string | null,
  adUsername: string | null
): Employee {
  const result = db
    .prepare('INSERT INTO employees (department_id, first_name, last_name, role, ad_username) VALUES (?, ?, ?, ?, ?)')
    .run(departmentId, firstName, lastName, role, adUsername);
  return db.prepare('SELECT * FROM employees WHERE id = ?').get(result.lastInsertRowid) as Employee;
}

export function updateEmployee(
  id: number,
  firstName: string,
  lastName: string,
  role: string | null,
  adUsername: string | null,
  active: number
): Employee {
  db.prepare(
    'UPDATE employees SET first_name = ?, last_name = ?, role = ?, ad_username = ?, active = ? WHERE id = ?'
  ).run(firstName, lastName, role, adUsername, active, id);
  return db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Employee;
}

export function deleteEmployee(id: number): void {
  db.prepare('UPDATE employees SET active = 0 WHERE id = ?').run(id);
}

// Schedule Entry CRUD
export function getScheduleEntries(employeeId: number, startDate: string, endDate: string): ScheduleEntry[] {
  return db
    .prepare('SELECT * FROM schedule_entries WHERE employee_id = ? AND date BETWEEN ? AND ? ORDER BY date')
    .all(employeeId, startDate, endDate) as ScheduleEntry[];
}

export function createScheduleEntry(
  employeeId: number,
  date: string,
  shiftTypeId: number | null,
  customStart: string | null,
  customEnd: string | null,
  absenceType: AbsenceType,
  note: string | null
): ScheduleEntry {
  // Delete existing entry if any (upsert behavior)
  db.prepare('DELETE FROM schedule_entries WHERE employee_id = ? AND date = ?').run(employeeId, date);

  const result = db
    .prepare(
      'INSERT INTO schedule_entries (employee_id, date, shift_type_id, custom_start, custom_end, absence_type, note) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note);
  return db.prepare('SELECT * FROM schedule_entries WHERE id = ?').get(result.lastInsertRowid) as ScheduleEntry;
}

export function updateScheduleEntry(
  id: number,
  shiftTypeId: number | null,
  customStart: string | null,
  customEnd: string | null,
  absenceType: AbsenceType,
  note: string | null
): ScheduleEntry {
  db.prepare(
    'UPDATE schedule_entries SET shift_type_id = ?, custom_start = ?, custom_end = ?, absence_type = ?, note = ? WHERE id = ?'
  ).run(shiftTypeId, customStart, customEnd, absenceType, note, id);
  return db.prepare('SELECT * FROM schedule_entries WHERE id = ?').get(id) as ScheduleEntry;
}

export function deleteScheduleEntry(id: number): void {
  db.prepare('DELETE FROM schedule_entries WHERE id = ?').run(id);
}

// Week Schedule Query
export function getWeekSchedule(departmentId: number, startDate: string, endDate: string): WeekScheduleRow[] {
  const employees = getEmployees(departmentId);
  const shiftTypes = getShiftTypes(departmentId);
  const shiftTypeMap = new Map(shiftTypes.map((st) => [st.id, st]));

  const entries = db
    .prepare(
      `
      SELECT se.* FROM schedule_entries se
      JOIN employees e ON se.employee_id = e.id
      WHERE e.department_id = ? AND se.date BETWEEN ? AND ?
    `
    )
    .all(departmentId, startDate, endDate) as ScheduleEntry[];

  const entryMap = new Map<string, ScheduleEntryWithDetails>();
  for (const entry of entries) {
    const key = `${entry.employee_id}-${entry.date}`;
    const entryWithDetails: ScheduleEntryWithDetails = {
      ...entry,
      shift_type: entry.shift_type_id ? shiftTypeMap.get(entry.shift_type_id) : undefined,
    };
    entryMap.set(key, entryWithDetails);
  }

  // Generate date range
  const dates: string[] = [];
  const current = new Date(startDate);
  const end = new Date(endDate);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }

  return employees.map((employee) => {
    const entriesForEmployee: { [date: string]: ScheduleEntryWithDetails | null } = {};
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

export function getDatabase(): Database.Database {
  return db;
}

export function debugEmployeesPerShift(departmentId: number, date: string) {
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
export function seedDemoData(): { departments: number; employees: number; entries: number } {
  // Clear all data first
  db.prepare('DELETE FROM schedule_entries').run();
  db.prepare('DELETE FROM employees').run();
  db.prepare('DELETE FROM shift_types').run();
  db.prepare('DELETE FROM departments').run();

  const absenceTypes: Array<'krank' | 'urlaub' | 'frei' | 'fortbildung'> = ['krank', 'urlaub', 'frei', 'fortbildung'];

  // Helper: Get monday of current week
  function getMonday(): Date {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  // Helper: Format date as YYYY-MM-DD
  function formatDate(date: Date): string {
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
  const deptA = insertDept.run('ITS A', '#EF4444').lastInsertRowid as number;
  const fruehA = insertShift.run(deptA, 'Früh', '06:00', '14:00', '#22C55E').lastInsertRowid as number;
  const spaetA = insertShift.run(deptA, 'Spät', '14:00', '22:00', '#F59E0B').lastInsertRowid as number;
  const nachtA = insertShift.run(deptA, 'Nacht', '22:00', '06:00', '#6366F1').lastInsertRowid as number;

  // 21 Mitarbeiter: Index 0-6 Früh, 7-13 Spät, 14-20 Nacht
  const employeesA = [
    // Früh (7 MA)
    insertEmployee.run(deptA, 'Anna', 'Müller', 'Stationsleitung').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Thomas', 'Schmidt', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Sarah', 'Weber', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Michael', 'Fischer', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Lisa', 'Wagner', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Claudia', 'Schwarz', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Martin', 'Braun', 'Pflegefachkraft').lastInsertRowid as number,
    // Spät (7 MA)
    insertEmployee.run(deptA, 'Peter', 'Becker', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Julia', 'Hoffmann', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Stefan', 'Schulz', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Maria', 'Koch', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Andreas', 'Richter', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Monika', 'Lange', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Patrick', 'Schmitt', 'Pflegefachkraft').lastInsertRowid as number,
    // Nacht (7 MA)
    insertEmployee.run(deptA, 'Christina', 'Klein', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Markus', 'Wolf', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Sandra', 'Schröder', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Christian', 'Neumann', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Melanie', 'Schmid', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Jan', 'Maier', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptA, 'Kathrin', 'Köhler', 'Pflegefachkraft').lastInsertRowid as number,
  ];

  // ============ DEPARTMENT 2: ITS B ============
  const deptB = insertDept.run('ITS B', '#3B82F6').lastInsertRowid as number;
  const fruehB = insertShift.run(deptB, 'Früh', '06:00', '14:00', '#22C55E').lastInsertRowid as number;
  const spaetB = insertShift.run(deptB, 'Spät', '14:00', '22:00', '#F59E0B').lastInsertRowid as number;
  const nachtB = insertShift.run(deptB, 'Nacht', '22:00', '06:00', '#6366F1').lastInsertRowid as number;

  // 27 Mitarbeiter: Index 0-8 Früh, 9-17 Spät, 18-26 Nacht
  const employeesB = [
    // Früh (9 MA)
    insertEmployee.run(deptB, 'Kerstin', 'Walter', 'Stationsleitung').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Matthias', 'Huber', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Andrea', 'Kaiser', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Alexander', 'Peters', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Simone', 'Möller', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Philipp', 'Scholz', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Anja', 'Jung', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Benjamin', 'Keller', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Sonja', 'Berger', 'Pflegefachkraft').lastInsertRowid as number,
    // Spät (9 MA)
    insertEmployee.run(deptB, 'Marcel', 'Roth', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Tanja', 'Haas', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Tim', 'Böhm', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Susanne', 'Lorenz', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Kevin', 'Simon', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Silke', 'Frank', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'René', 'Albrecht', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Manuela', 'Winter', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Jens', 'Ludwig', 'Pflegefachkraft').lastInsertRowid as number,
    // Nacht (9 MA)
    insertEmployee.run(deptB, 'Nadine', 'Schubert', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Torsten', 'Engel', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Daniela', 'Horn', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Sven', 'Brandt', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Katja', 'Heinrich', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Holger', 'Arnold', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Britta', 'Fuchs', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Carsten', 'Schäfer', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptB, 'Iris', 'Günther', 'Pflegefachkraft').lastInsertRowid as number,
  ];

  // ============ DEPARTMENT 3: N1 ============
  const deptN = insertDept.run('N1', '#10B981').lastInsertRowid as number;
  const fruehN = insertShift.run(deptN, 'Früh', '06:00', '14:00', '#22C55E').lastInsertRowid as number;
  const spaetN = insertShift.run(deptN, 'Spät', '14:00', '22:00', '#F59E0B').lastInsertRowid as number;
  const nachtN = insertShift.run(deptN, 'Nacht', '22:00', '06:00', '#6366F1').lastInsertRowid as number;

  // 27 Mitarbeiter: Index 0-8 Früh, 9-17 Spät, 18-26 Nacht
  const employeesN = [
    // Früh (9 MA)
    insertEmployee.run(deptN, 'Gabi', 'Lindner', 'Stationsleitung').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Ralf', 'Kühn', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Beate', 'Pfeiffer', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Volker', 'Weiß', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Doris', 'Seidel', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Klaus', 'Otto', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Renate', 'Groß', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Werner', 'Hahn', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Ingrid', 'Kraus', 'Pflegefachkraft').lastInsertRowid as number,
    // Spät (9 MA)
    insertEmployee.run(deptN, 'Elke', 'Stein', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Norbert', 'Jäger', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Ursula', 'Schreiber', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Bernd', 'Graf', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Hannelore', 'Dietrich', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Wolfgang', 'Kuhn', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Christa', 'Ziegler', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Gerhard', 'Busch', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Helga', 'Franke', 'Pflegefachkraft').lastInsertRowid as number,
    // Nacht (9 MA)
    insertEmployee.run(deptN, 'Erika', 'Kraft', 'Fachpfleger').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Günter', 'Beck', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Margit', 'Wolff', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Hans', 'Barth', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Monika', 'Auer', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Karl', 'Krämer', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Ruth', 'Paul', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Horst', 'Bauer', 'Pflegefachkraft').lastInsertRowid as number,
    insertEmployee.run(deptN, 'Inge', 'Reuter', 'Pflegefachkraft').lastInsertRowid as number,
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
        let shiftId: number;
        if (empIdx < 7) {
          shiftId = shifts[0]; // Früh
        } else if (empIdx < 14) {
          shiftId = shifts[1]; // Spät
        } else {
          shiftId = shifts[2]; // Nacht
        }

        insertEntry.run(empId, dateStr, shiftId, null);
      });
    });
  }

  return {
    departments: (db.prepare('SELECT COUNT(*) as c FROM departments').get() as { c: number }).c,
    employees: (db.prepare('SELECT COUNT(*) as c FROM employees').get() as { c: number }).c,
    entries: (db.prepare('SELECT COUNT(*) as c FROM schedule_entries').get() as { c: number }).c,
  };
}
