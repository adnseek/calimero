const Database = require('better-sqlite3');
const path = require('path');
const os = require('os');

// Get the database path (same as Electron app uses)
const userDataPath = path.join(os.homedir(), 'Library', 'Application Support', 'krankenhaus-dienstplan');
const dbPath = path.join(userDataPath, 'dienstplan.db');

console.log('Database path:', dbPath);

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// German first names
const firstNames = [
  'Anna', 'Thomas', 'Sarah', 'Michael', 'Lisa', 'Peter', 'Julia', 'Stefan',
  'Maria', 'Andreas', 'Christina', 'Markus', 'Sandra', 'Christian', 'Claudia',
  'Martin', 'Sabine', 'Daniel', 'Nicole', 'Frank', 'Monika', 'Patrick', 'Petra',
  'Tobias', 'Stefanie', 'Oliver', 'Melanie', 'Jan', 'Kathrin', 'Florian',
  'Birgit', 'Sebastian', 'Kerstin', 'Matthias', 'Andrea', 'Alexander', 'Simone',
  'Philipp', 'Anja', 'Benjamin', 'Sonja', 'Dennis', 'Heike', 'Marcel', 'Tanja',
  'Tim', 'Susanne', 'Kevin', 'Silke', 'René', 'Manuela', 'Jens', 'Yvonne'
];

// German last names
const lastNames = [
  'Müller', 'Schmidt', 'Weber', 'Fischer', 'Wagner', 'Becker', 'Hoffmann', 'Schulz',
  'Koch', 'Richter', 'Klein', 'Wolf', 'Schröder', 'Neumann', 'Schwarz', 'Braun',
  'Zimmermann', 'Krüger', 'Hofmann', 'Hartmann', 'Lange', 'Schmitt', 'Werner', 'Meier',
  'Krause', 'Lehmann', 'Schmid', 'Maier', 'Köhler', 'Herrmann', 'König', 'Mayer',
  'Walter', 'Huber', 'Kaiser', 'Peters', 'Möller', 'Scholz', 'Jung', 'Keller'
];

const roles = [
  'Stationsleitung', 'Fachpfleger', 'Fachpflegerin', 'Pflegefachkraft',
  'Gesundheitspfleger', 'Gesundheitspflegerin', 'Auszubildende/r', 'Praktikant/in'
];

const absenceTypes = ['krank', 'urlaub', 'frei', 'fortbildung'];

// Helper to get random element
const random = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Generate unique name combinations
function generateUniqueNames(count) {
  const names = new Set();
  while (names.size < count) {
    const first = random(firstNames);
    const last = random(lastNames);
    names.add(`${first}|${last}`);
  }
  return Array.from(names).map(n => {
    const [first, last] = n.split('|');
    return { first, last };
  });
}

// Get date string
function getDateStr(baseDate, offsetDays) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

// Get monday of current week
function getMonday() {
  const today = new Date();
  const day = today.getDay();
  const diff = today.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(today.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

// Create a department with employees and schedule
function createDepartment(name, color, employeeCount) {
  console.log(`\nCreating department: ${name} with ${employeeCount} employees...`);

  // Insert department
  const deptResult = db.prepare('INSERT INTO departments (name, color) VALUES (?, ?)').run(name, color);
  const deptId = deptResult.lastInsertRowid;

  // Create shift types
  const insertShift = db.prepare(
    'INSERT INTO shift_types (department_id, name, start_time, end_time, color) VALUES (?, ?, ?, ?, ?)'
  );
  const fruehId = insertShift.run(deptId, 'Früh', '06:00', '14:00', '#22C55E').lastInsertRowid;
  const spaetId = insertShift.run(deptId, 'Spät', '14:00', '22:00', '#F59E0B').lastInsertRowid;
  const nachtId = insertShift.run(deptId, 'Nacht', '22:00', '06:00', '#6366F1').lastInsertRowid;
  const shiftIds = [fruehId, spaetId, nachtId];

  // Create employees
  const names = generateUniqueNames(employeeCount);
  const insertEmployee = db.prepare(
    'INSERT INTO employees (department_id, first_name, last_name, role) VALUES (?, ?, ?, ?)'
  );

  const employeeIds = [];
  names.forEach((name, idx) => {
    // First employee is always Stationsleitung
    const role = idx === 0 ? 'Stationsleitung' : random(roles.slice(1));
    const result = insertEmployee.run(deptId, name.first, name.last, role);
    employeeIds.push(result.lastInsertRowid);
  });

  // Create schedule entries for 4 weeks (2 past, current, 1 future)
  const monday = getMonday();
  const startMonday = new Date(monday);
  startMonday.setDate(startMonday.getDate() - 14); // 2 weeks ago

  const insertEntry = db.prepare(
    'INSERT OR REPLACE INTO schedule_entries (employee_id, date, shift_type_id, absence_type, note) VALUES (?, ?, ?, ?, ?)'
  );

  // For each week
  for (let week = 0; week < 4; week++) {
    const weekStart = new Date(startMonday);
    weekStart.setDate(weekStart.getDate() + (week * 7));

    // For each employee
    employeeIds.forEach((empId, empIdx) => {
      // Determine shift pattern for this employee this week
      const pattern = empIdx % 4; // 4 different patterns

      for (let day = 0; day < 7; day++) {
        const dateStr = getDateStr(weekStart, day);
        const isWeekend = day >= 5;

        // ~10% chance of absence
        if (Math.random() < 0.1) {
          const absenceType = random(absenceTypes);
          insertEntry.run(empId, dateStr, null, absenceType, null);
          continue;
        }

        // ~20% chance of no shift on any given day
        if (Math.random() < 0.2) {
          continue;
        }

        // Assign shift based on pattern and day
        let shiftId;
        switch (pattern) {
          case 0: // Früh pattern
            shiftId = isWeekend ? (Math.random() < 0.5 ? fruehId : null) : fruehId;
            break;
          case 1: // Spät pattern
            shiftId = isWeekend ? (Math.random() < 0.5 ? spaetId : null) : spaetId;
            break;
          case 2: // Nacht pattern
            shiftId = isWeekend ? nachtId : (day < 4 ? nachtId : null);
            break;
          case 3: // Mixed pattern
            if (isWeekend) {
              shiftId = Math.random() < 0.3 ? random(shiftIds) : null;
            } else {
              shiftId = day < 3 ? fruehId : spaetId;
            }
            break;
        }

        if (shiftId) {
          insertEntry.run(empId, dateStr, shiftId, null, null);
        }
      }
    });
  }

  console.log(`  Created ${employeeIds.length} employees with schedule entries`);
  return deptId;
}

// Main seed function
function seed() {
  console.log('Starting database seed...');
  console.log('Clearing existing data...');

  // Clear existing data
  db.prepare('DELETE FROM schedule_entries').run();
  db.prepare('DELETE FROM employees').run();
  db.prepare('DELETE FROM shift_types').run();
  db.prepare('DELETE FROM departments').run();

  // Reset autoincrement
  db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('departments', 'employees', 'shift_types', 'schedule_entries')").run();

  // Create departments
  createDepartment('ITS A', '#EF4444', 50);  // Red - 50 employees
  createDepartment('ITS B', '#3B82F6', 20);  // Blue - 20 employees
  createDepartment('N1', '#10B981', 5);       // Green - 5 employees

  // Summary
  const deptCount = db.prepare('SELECT COUNT(*) as count FROM departments').get();
  const empCount = db.prepare('SELECT COUNT(*) as count FROM employees').get();
  const entryCount = db.prepare('SELECT COUNT(*) as count FROM schedule_entries').get();

  console.log('\n=== Seed Complete ===');
  console.log(`Departments: ${deptCount.count}`);
  console.log(`Employees: ${empCount.count}`);
  console.log(`Schedule Entries: ${entryCount.count}`);
}

// Run seed
try {
  seed();
  db.close();
  console.log('\nDatabase closed successfully.');
} catch (error) {
  console.error('Seed error:', error);
  db.close();
  process.exit(1);
}
