import { useState, useCallback } from 'react';
import type {
  Department,
  ShiftType,
  Employee,
  ScheduleEntry,
  WeekScheduleRow,
  AbsenceType,
} from '../../shared/types';

export function useDepartments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await window.api.getDepartments();
      setDepartments(data);
    } finally {
      setLoading(false);
    }
  }, []);

  const createDepartment = useCallback(async (name: string, color: string) => {
    const dept = await window.api.createDepartment(name, color);
    setDepartments((prev) => [...prev, dept].sort((a, b) => a.name.localeCompare(b.name)));
    return dept;
  }, []);

  const updateDepartment = useCallback(async (id: number, name: string, color: string) => {
    const dept = await window.api.updateDepartment(id, name, color);
    setDepartments((prev) =>
      prev.map((d) => (d.id === id ? dept : d)).sort((a, b) => a.name.localeCompare(b.name))
    );
    return dept;
  }, []);

  const deleteDepartment = useCallback(async (id: number) => {
    await window.api.deleteDepartment(id);
    setDepartments((prev) => prev.filter((d) => d.id !== id));
  }, []);

  return {
    departments,
    loading,
    fetchDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
  };
}

export function useShiftTypes(departmentId: number | null) {
  const [shiftTypes, setShiftTypes] = useState<ShiftType[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchShiftTypes = useCallback(async () => {
    if (!departmentId) return;
    setLoading(true);
    try {
      const data = await window.api.getShiftTypes(departmentId);
      setShiftTypes(data);
    } finally {
      setLoading(false);
    }
  }, [departmentId]);

  const createShiftType = useCallback(
    async (name: string, startTime: string, endTime: string, color: string) => {
      if (!departmentId) return;
      const st = await window.api.createShiftType(departmentId, name, startTime, endTime, color);
      setShiftTypes((prev) => [...prev, st]);
      return st;
    },
    [departmentId]
  );

  const updateShiftType = useCallback(
    async (id: number, name: string, startTime: string, endTime: string, color: string) => {
      const st = await window.api.updateShiftType(id, name, startTime, endTime, color);
      setShiftTypes((prev) => prev.map((s) => (s.id === id ? st : s)));
      return st;
    },
    []
  );

  const deleteShiftType = useCallback(async (id: number) => {
    await window.api.deleteShiftType(id);
    setShiftTypes((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return {
    shiftTypes,
    loading,
    fetchShiftTypes,
    createShiftType,
    updateShiftType,
    deleteShiftType,
  };
}

export function useEmployees(departmentId: number | null) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEmployees = useCallback(async () => {
    if (!departmentId) return;
    setLoading(true);
    try {
      const data = await window.api.getEmployees(departmentId);
      setEmployees(data);
    } finally {
      setLoading(false);
    }
  }, [departmentId]);

  const createEmployee = useCallback(
    async (firstName: string, lastName: string, role: string | null, adUsername: string | null) => {
      if (!departmentId) return;
      const emp = await window.api.createEmployee(departmentId, firstName, lastName, role, adUsername);
      setEmployees((prev) =>
        [...prev, emp].sort((a, b) => `${a.last_name}${a.first_name}`.localeCompare(`${b.last_name}${b.first_name}`))
      );
      return emp;
    },
    [departmentId]
  );

  const updateEmployee = useCallback(
    async (
      id: number,
      firstName: string,
      lastName: string,
      role: string | null,
      adUsername: string | null,
      active: number
    ) => {
      const emp = await window.api.updateEmployee(id, firstName, lastName, role, adUsername, active);
      setEmployees((prev) =>
        prev
          .map((e) => (e.id === id ? emp : e))
          .filter((e) => e.active === 1)
          .sort((a, b) => `${a.last_name}${a.first_name}`.localeCompare(`${b.last_name}${b.first_name}`))
      );
      return emp;
    },
    []
  );

  const deleteEmployee = useCallback(async (id: number) => {
    await window.api.deleteEmployee(id);
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return {
    employees,
    loading,
    fetchEmployees,
    createEmployee,
    updateEmployee,
    deleteEmployee,
  };
}

export function useWeekSchedule(departmentId: number | null) {
  const [schedule, setSchedule] = useState<WeekScheduleRow[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchWeekSchedule = useCallback(
    async (startDate: string, endDate: string) => {
      if (!departmentId) return;
      setLoading(true);
      try {
        const data = await window.api.getWeekSchedule(departmentId, startDate, endDate);
        setSchedule(data);
      } finally {
        setLoading(false);
      }
    },
    [departmentId]
  );

  const createScheduleEntry = useCallback(
    async (
      employeeId: number,
      date: string,
      shiftTypeId: number | null,
      customStart: string | null,
      customEnd: string | null,
      absenceType: AbsenceType,
      note: string | null
    ): Promise<ScheduleEntry> => {
      return await window.api.createScheduleEntry(employeeId, date, shiftTypeId, customStart, customEnd, absenceType, note);
    },
    []
  );

  const deleteScheduleEntry = useCallback(async (id: number) => {
    await window.api.deleteScheduleEntry(id);
  }, []);

  return {
    schedule,
    loading,
    fetchWeekSchedule,
    createScheduleEntry,
    deleteScheduleEntry,
  };
}
