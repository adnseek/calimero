import { useState } from 'react';
import type { Department } from '../../shared/types';

interface SidebarProps {
  departments: Department[];
  selectedDepartment: Department | null;
  onSelectDepartment: (dept: Department) => void;
  onCreateDepartment: (name: string, color: string) => Promise<Department>;
  onUpdateDepartment: (id: number, name: string, color: string) => Promise<Department>;
  onDeleteDepartment: (id: number) => Promise<void>;
  currentView: string;
  onViewChange: (view: 'schedule' | 'employees' | 'shifts' | 'print') => void;
  onSeedDemoData?: () => Promise<void>;
}

const COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#06B6D4',
];

export default function Sidebar({
  departments,
  selectedDepartment,
  onSelectDepartment,
  onCreateDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  currentView,
  onViewChange,
  onSeedDemoData,
}: SidebarProps) {
  const [showAddDept, setShowAddDept] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptColor, setDeptColor] = useState(COLORS[0]);

  const handleAddDept = async () => {
    if (!deptName.trim()) return;
    const dept = await onCreateDepartment(deptName.trim(), deptColor);
    onSelectDepartment(dept);
    setShowAddDept(false);
    setDeptName('');
    setDeptColor(COLORS[0]);
  };

  const handleEditDept = async () => {
    if (!editingDept || !deptName.trim()) return;
    const dept = await onUpdateDepartment(editingDept.id, deptName.trim(), deptColor);
    if (selectedDepartment?.id === editingDept.id) {
      onSelectDepartment(dept);
    }
    setEditingDept(null);
    setDeptName('');
    setDeptColor(COLORS[0]);
  };

  const handleDeleteDept = async (id: number) => {
    if (!confirm('Abteilung wirklich löschen? Alle zugehörigen Daten werden gelöscht.')) return;
    await onDeleteDepartment(id);
    if (selectedDepartment?.id === id) {
      onSelectDepartment(departments.find((d) => d.id !== id) as Department);
    }
  };

  const startEdit = (dept: Department) => {
    setEditingDept(dept);
    setDeptName(dept.name);
    setDeptColor(dept.color);
  };

  const cancelEdit = () => {
    setEditingDept(null);
    setShowAddDept(false);
    setDeptName('');
    setDeptColor(COLORS[0]);
  };

  return (
    <aside className="w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 flex flex-col no-print rounded-tl-xl">
      {/* Logo / Title */}
      <div className="pt-8 pb-4 px-4 border-b border-gray-200 dark:border-slate-700 drag-region">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white no-drag">Dienstplan</h2>
      </div>

      {/* Departments */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Abteilungen</h3>
          <button
            onClick={() => setShowAddDept(true)}
            className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors"
            title="Abteilung hinzufügen"
          >
            <svg className="w-4 h-4 text-gray-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {/* Add/Edit Department Form */}
        {(showAddDept || editingDept) && (
          <div className="mb-4 p-3 bg-gray-50 dark:bg-slate-700 rounded-lg">
            <input
              type="text"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder="Abteilungsname"
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              autoFocus
            />
            <div className="flex gap-1 mt-2">
              {COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => setDeptColor(color)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    deptColor === color ? 'ring-2 ring-offset-2 ring-gray-400 dark:ring-slate-400 dark:ring-offset-slate-700 scale-110' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={editingDept ? handleEditDept : handleAddDept}
                className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                {editingDept ? 'Speichern' : 'Hinzufügen'}
              </button>
              <button
                onClick={cancelEdit}
                className="px-3 py-1.5 text-gray-600 dark:text-slate-300 text-sm font-medium hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors"
              >
                Abbrechen
              </button>
            </div>
          </div>
        )}

        {/* Department List */}
        <ul className="space-y-1">
          {departments.map((dept) => (
            <li key={dept.id}>
              <button
                onClick={() => onSelectDepartment(dept)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors group ${
                  selectedDepartment?.id === dept.id
                    ? 'bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-white'
                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: dept.color }} />
                <span className="flex-1 truncate text-sm font-medium">{dept.name}</span>
                <div className="hidden group-hover:flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startEdit(dept);
                    }}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-slate-600 rounded"
                    title="Bearbeiten"
                  >
                    <svg className="w-3.5 h-3.5 text-gray-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteDept(dept.id);
                    }}
                    className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                    title="Löschen"
                  >
                    <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Demo Data Button */}
      {onSeedDemoData && (
        <div className="px-4 pb-2">
          <button
            onClick={async () => {
              if (!confirm('Demo-Daten neu generieren? Alle bestehenden Daten werden ersetzt.')) return;
              setSeeding(true);
              await onSeedDemoData();
              setSeeding(false);
            }}
            disabled={seeding}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <svg className={`w-4 h-4 ${seeding ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {seeding ? 'Generiere...' : 'Demo-Daten laden'}
          </button>
        </div>
      )}

      {/* Navigation */}
      {selectedDepartment && (
        <nav className="border-t border-gray-200 dark:border-slate-700 p-4">
          <ul className="space-y-1">
            <li>
              <button
                onClick={() => onViewChange('schedule')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                  currentView === 'schedule'
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span className="text-sm font-medium">Dienstplan</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => onViewChange('employees')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                  currentView === 'employees'
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
                <span className="text-sm font-medium">Mitarbeiter</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => onViewChange('shifts')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                  currentView === 'shifts'
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="text-sm font-medium">Schichttypen</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => onViewChange('print')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                  currentView === 'print'
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                  />
                </svg>
                <span className="text-sm font-medium">Drucken</span>
              </button>
            </li>
          </ul>
        </nav>
      )}
    </aside>
  );
}
