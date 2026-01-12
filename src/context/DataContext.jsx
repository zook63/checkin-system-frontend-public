import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { storage, uid } from '../utils/storage.js';
import { combine, rangesOverlap } from '../utils/time.js';
import { combinedSeed, mulberry32 } from '../utils/seed.js';

const DataContext = createContext(null);

const SEED_EMPLOYEES = [
  {
    id: 'emp-anna',
    name: 'Anna Chen',
    username: 'anna',
    password: 'password',
    role: 'employee',
    department: 'Therapy',
    title: 'Senior Therapist',
    createdAt: new Date('2025-09-15').toISOString()
  },
  {
    id: 'emp-ben',
    name: 'Ben Patel',
    username: 'ben',
    password: 'password',
    role: 'employee',
    department: 'Therapy',
    title: 'Therapist',
    createdAt: new Date('2025-09-20').toISOString()
  },
  {
    id: 'emp-clara',
    name: 'Clara Diaz',
    username: 'clara',
    password: 'password',
    role: 'employee',
    department: 'Wellness',
    title: 'Wellness Coach',
    createdAt: new Date('2025-10-02').toISOString()
  },
  {
    id: 'emp-misty',
    name: 'Misty Johnson',
    username: 'misty',
    password: 'password',
    role: 'employee',
    department: 'Child Care',
    title: 'Teacher',
    createdAt: new Date('2025-10-15').toISOString()
  },
  {
    id: 'emp-april',
    name: 'April Xu',
    username: 'april',
    password: 'password',
    role: 'employee',
    department: 'Child Care',
    title: 'Teacher',
    createdAt: new Date('2025-10-20').toISOString()
  },
  {
    id: 'emp-mgr',
    name: 'Morgan Reed',
    username: 'morgan',
    password: 'password',
    role: 'employer',
    department: 'Operations',
    title: 'Operations Manager',
    createdAt: new Date('2025-09-01').toISOString()
  },
  {
    id: 'emp-kaituo',
    name: 'Kaituo Xu',
    username: 'kaituoxu',
    password: 'password',
    role: 'employer',
    department: 'Operations',
    title: 'IT Support',
    createdAt: new Date('2025-09-01').toISOString()
  },
  {
    id: 'emp-yuan',
    name: 'Yuan Yao',
    username: 'yuanyao',
    password: 'password',
    role: 'employer',
    department: 'Operations',
    title: 'Operations Manager',
    createdAt: new Date('2025-09-01').toISOString()
  }
];

const SCHEDULE_NOTES = [
  'Follow-up session.',
  'Initial intake; full assessment.',
  'Continued rehabilitation plan.',
  'Deep tissue, 60 minutes.',
  'Lower back focus.',
  'Knee rehab.',
  'Postural correction exercises.',
  ''
];

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const isWeekend = (date) => {
  const dow = date.getDay();
  return dow === 0 || dow === 6;
};

const setMinutes = (day, totalMinutes) => {
  const d = new Date(day);
  d.setHours(Math.floor(totalMinutes / 60), totalMinutes % 60, 0, 0);
  return d;
};

// Shift windows (in minutes from midnight).
const MORNING_START = 9 * 60;       // 09:00
const MORNING_END = 12 * 60;        // 12:00
const AFTERNOON_START = 13 * 60;    // 13:00
const AFTERNOON_END = 17 * 60;      // 17:00

// For a given day, deterministically pick 2 employees for the morning shift
// and 2 for the afternoon shift. The same employee may be in both — they
// work a full day. Returns { morning: Set<id>, afternoon: Set<id> }.
const assignShifts = (day, workers) => {
  if (workers.length <= 2) {
    const all = new Set(workers.map((w) => w.id));
    return { morning: all, afternoon: all };
  }
  const pickTwo = (rand) => {
    const pool = workers.map((w) => w.id);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return new Set(pool.slice(0, 2));
  };
  return {
    morning: pickTwo(mulberry32(combinedSeed(day, 'shift:morning'))),
    afternoon: pickTwo(mulberry32(combinedSeed(day, 'shift:afternoon')))
  };
};

// Fill a contiguous time window with 1..2 therapy sessions.
// Sessions always start on a quarter-hour boundary (:00, :15, :30, :45)
// and last either 60 or 90 minutes.
const fillBlock = (rand, blockStart, blockEnd) => {
  const sessions = [];
  let cursor = blockStart; // already on a :00 boundary
  const target = 1 + Math.floor(rand() * 2); // 1..2 sessions per block
  for (let i = 0; i < target; i += 1) {
    // Insert a gap of 0, 15 or 30 minutes before the next session.
    const gapMin = Math.floor(rand() * 3) * 15;
    const startMin = cursor + gapMin;
    const duration = rand() < 0.5 ? 60 : 90; // 1 hour or 90 minutes
    const endMin = startMin + duration;
    if (endMin > blockEnd) break;
    sessions.push({ startMin, endMin });
    cursor = endMin;
  }
  return sessions;
};

// Generate ~45 days of schedules (-30 past .. +14 future).
// Each weekday: 2 employees in morning, 2 in afternoon (overlap = full day).
const seedSchedules = (employees) => {
  const out = [];
  const today = startOfDay(new Date());
  const workers = employees.filter((e) => e.role === 'employee');

  for (let offset = -30; offset <= 14; offset += 1) {
    const day = new Date(today);
    day.setDate(day.getDate() + offset);
    if (isWeekend(day)) continue;

    const { morning, afternoon } = assignShifts(day, workers);

    for (const emp of workers) {
      const inAM = morning.has(emp.id);
      const inPM = afternoon.has(emp.id);
      if (!inAM && !inPM) continue;

      const rand = mulberry32(combinedSeed(day, `sched:${emp.id}`));
      const blocks = [];
      if (inAM) blocks.push([MORNING_START, MORNING_END]);
      if (inPM) blocks.push([AFTERNOON_START, AFTERNOON_END]);

      let idx = 0;
      for (const [bStart, bEnd] of blocks) {
        const sessions = fillBlock(rand, bStart, bEnd);
        for (const { startMin, endMin } of sessions) {
          const note = SCHEDULE_NOTES[Math.floor(rand() * SCHEDULE_NOTES.length)];

          out.push({
            id: `sd-${day.toISOString().slice(0, 10)}-${emp.id}-${idx}`,
            employeeId: emp.id,
            title: 'Therapy',
            notes: note,
            start: setMinutes(day, startMin).toISOString(),
            end: setMinutes(day, endMin).toISOString(),
            createdAt: day.toISOString()
          });
          idx += 1;
        }
      }
    }
  }
  return out;
};

// Generate ~30 days of historical check-ins. Same shift assignment as schedules,
// so attendance always shows 2 morning + 2 afternoon (overlap = full day).
const seedCheckins = (employees) => {
  const out = [];
  const now = new Date();
  const today = startOfDay(now);
  const workers = employees.filter((e) => e.role === 'employee');

  for (let offset = -30; offset <= 0; offset += 1) {
    const day = new Date(today);
    day.setDate(day.getDate() + offset);
    if (isWeekend(day)) continue;

    const { morning, afternoon } = assignShifts(day, workers);

    for (const emp of workers) {
      const inAM = morning.has(emp.id);
      const inPM = afternoon.has(emp.id);
      if (!inAM && !inPM) continue;

      const rand = mulberry32(combinedSeed(day, `chk:${emp.id}`));

      let inMin;
      let outMin;
      if (inAM && inPM) {
        // Full day: arrive a bit before 9, leave a bit after 5.
        inMin = 8 * 60 + 30 + Math.floor(rand() * 25);   // 8:30..8:55
        outMin = 17 * 60 + Math.floor(rand() * 25);      // 17:00..17:25
      } else if (inAM) {
        inMin = 8 * 60 + 30 + Math.floor(rand() * 25);   // 8:30..8:55
        outMin = 12 * 60 + Math.floor(rand() * 15);      // 12:00..12:15
      } else {
        inMin = 12 * 60 + 45 + Math.floor(rand() * 15);  // 12:45..13:00
        outMin = 17 * 60 + Math.floor(rand() * 25);      // 17:00..17:25
      }

      const checkIn = setMinutes(day, inMin);
      const checkOut = setMinutes(day, outMin);

      const isToday = offset === 0;
      let finalCheckOut = checkOut.toISOString();
      if (isToday) {
        if (now < checkIn) continue; // not yet checked in
        if (now < checkOut) finalCheckOut = null; // still on shift
      }

      out.push({
        id: `ck-${day.toISOString().slice(0, 10)}-${emp.id}`,
        employeeId: emp.id,
        checkIn: checkIn.toISOString(),
        checkOut: finalCheckOut
      });
    }
  }
  return out;
};

const ensureSeed = () => {
  if (!storage.get('employees')) storage.set('employees', SEED_EMPLOYEES);

  // Migrate older records that had `email` but no `username`.
  let employees = storage.get('employees', []);
  let changed = false;
  employees = employees.map((e) => {
    if (e.username) return e;
    changed = true;
    const fromEmail = e.email ? e.email.split('@')[0] : '';
    const fromName = (e.name || '').toLowerCase().split(/\s+/)[0] || 'user';
    return { ...e, username: (fromEmail || fromName).replace(/[^a-z0-9._-]/gi, '') };
  });

  // Backfill any new seed accounts (e.g. added after first run) so existing
  // browsers pick up newly-shipped users without needing a manual reset.
  for (const seed of SEED_EMPLOYEES) {
    const exists = employees.some(
      (e) =>
        e.id === seed.id ||
        (e.username || '').toLowerCase() === seed.username.toLowerCase()
    );
    if (!exists) {
      employees.push(seed);
      changed = true;
    }
  }
  if (changed) storage.set('employees', employees);

  if (!storage.get('schedules')) storage.set('schedules', seedSchedules(employees));
  if (!storage.get('checkins')) storage.set('checkins', seedCheckins(employees));
  if (!storage.get('activity')) storage.set('activity', []);
};

export function DataProvider({ children }) {
  const [employees, setEmployees] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    ensureSeed();
    setEmployees(storage.get('employees', []));
    setSchedules(storage.get('schedules', []));
    setCheckins(storage.get('checkins', []));
    setActivity(storage.get('activity', []));
  }, []);

  const persist = (k, value, setter) => {
    storage.set(k, value);
    setter(value);
  };

  const logActivity = (entry) => {
    const next = [
      { id: uid(), at: new Date().toISOString(), ...entry },
      ...storage.get('activity', [])
    ].slice(0, 200);
    persist('activity', next, setActivity);
  };

  // Employees
  const addEmployee = (data) => {
    const newEmp = {
      id: uid(),
      role: 'employee',
      createdAt: new Date().toISOString(),
      ...data
    };
    const next = [...employees, newEmp];
    persist('employees', next, setEmployees);
    logActivity({ type: 'employee.created', message: `Added employee ${newEmp.name}` });
    return newEmp;
  };

  const updateEmployee = (id, patch) => {
    const next = employees.map((e) => (e.id === id ? { ...e, ...patch } : e));
    persist('employees', next, setEmployees);
    logActivity({ type: 'employee.updated', message: `Updated employee ${id}` });
  };

  const removeEmployee = (id) => {
    const next = employees.filter((e) => e.id !== id);
    persist('employees', next, setEmployees);
    persist('schedules', schedules.filter((s) => s.employeeId !== id), setSchedules);
    persist('checkins', checkins.filter((c) => c.employeeId !== id), setCheckins);
    logActivity({ type: 'employee.removed', message: `Removed employee ${id}` });
  };

  // Schedules — with conflict detection
  const findConflict = (employeeId, startISO, endISO, ignoreId = null) => {
    const start = new Date(startISO).getTime();
    const end = new Date(endISO).getTime();
    return schedules.find((s) => {
      if (s.employeeId !== employeeId) return false;
      if (ignoreId && s.id === ignoreId) return false;
      return rangesOverlap(start, end, new Date(s.start).getTime(), new Date(s.end).getTime());
    });
  };

  const addSchedule = ({ employeeId, title, notes, date, startTime, endTime }) => {
    const start = combine(date, startTime);
    const end = combine(date, endTime);
    if (!(start < end)) {
      return { ok: false, error: 'End time must be after start time.' };
    }
    const conflict = findConflict(employeeId, start.toISOString(), end.toISOString());
    if (conflict) {
      return {
        ok: false,
        error: `Conflicts with "${conflict.title}" on this employee's calendar.`
      };
    }
    const created = {
      id: uid(),
      employeeId,
      title,
      notes: notes || '',
      start: start.toISOString(),
      end: end.toISOString(),
      createdAt: new Date().toISOString()
    };
    const next = [...schedules, created];
    persist('schedules', next, setSchedules);
    logActivity({
      type: 'schedule.created',
      message: `Scheduled "${title}"`,
      employeeId
    });
    return { ok: true, schedule: created };
  };

  const updateSchedule = (id, patch) => {
    const existing = schedules.find((s) => s.id === id);
    if (!existing) return { ok: false, error: 'Schedule not found.' };
    const merged = { ...existing, ...patch };
    if (new Date(merged.start) >= new Date(merged.end)) {
      return { ok: false, error: 'End time must be after start time.' };
    }
    const conflict = findConflict(merged.employeeId, merged.start, merged.end, id);
    if (conflict) {
      return {
        ok: false,
        error: `Conflicts with "${conflict.title}" on this employee's calendar.`
      };
    }
    const next = schedules.map((s) => (s.id === id ? merged : s));
    persist('schedules', next, setSchedules);
    logActivity({
      type: 'schedule.updated',
      message: `Updated "${merged.title}"`,
      employeeId: merged.employeeId
    });
    return { ok: true, schedule: merged };
  };

  const removeSchedule = (id) => {
    const target = schedules.find((s) => s.id === id);
    const next = schedules.filter((s) => s.id !== id);
    persist('schedules', next, setSchedules);
    if (target) {
      logActivity({
        type: 'schedule.removed',
        message: `Removed "${target.title}"`,
        employeeId: target.employeeId
      });
    }
  };

  // Check-ins
  const openCheckinFor = (employeeId) =>
    checkins.find((c) => c.employeeId === employeeId && !c.checkOut);

  const checkIn = (employeeId) => {
    if (openCheckinFor(employeeId)) {
      return { ok: false, error: 'You already have an open check-in.' };
    }
    const created = {
      id: uid(),
      employeeId,
      checkIn: new Date().toISOString(),
      checkOut: null
    };
    const next = [created, ...checkins];
    persist('checkins', next, setCheckins);
    logActivity({ type: 'checkin.in', message: 'Checked in', employeeId });
    return { ok: true, checkin: created };
  };

  const checkOut = (employeeId) => {
    const open = openCheckinFor(employeeId);
    if (!open) return { ok: false, error: 'No open check-in to close.' };
    const updated = { ...open, checkOut: new Date().toISOString() };
    const next = checkins.map((c) => (c.id === open.id ? updated : c));
    persist('checkins', next, setCheckins);
    logActivity({ type: 'checkin.out', message: 'Checked out', employeeId });
    return { ok: true, checkin: updated };
  };

  // Re-roll all date-seeded data (schedules + check-ins) for the current date.
  // User-created entries (which have random `uid()` ids — not the deterministic
  // `sd-…` / `ck-…` seed pattern) are preserved.
  const regenerateSeedData = () => {
    const emps = storage.get('employees', []);
    const seededSchedules = seedSchedules(emps);
    const seededCheckins = seedCheckins(emps);

    const userSchedules = storage
      .get('schedules', [])
      .filter((s) => !String(s.id).startsWith('sd-'));
    const userCheckins = storage
      .get('checkins', [])
      .filter((c) => !String(c.id).startsWith('ck-'));

    const allSchedules = [...seededSchedules, ...userSchedules];
    const allCheckins = [...seededCheckins, ...userCheckins];

    persist('schedules', allSchedules, setSchedules);
    persist('checkins', allCheckins, setCheckins);
  };

  const value = useMemo(
    () => ({
      employees,
      schedules,
      checkins,
      activity,
      addEmployee,
      updateEmployee,
      removeEmployee,
      addSchedule,
      updateSchedule,
      removeSchedule,
      findConflict,
      checkIn,
      checkOut,
      openCheckinFor,
      regenerateSeedData,
      resetAll: () => {
        storage.clearAll();
        ensureSeed();
        setEmployees(storage.get('employees', []));
        setSchedules(storage.get('schedules', []));
        setCheckins(storage.get('checkins', []));
        setActivity(storage.get('activity', []));
      }
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [employees, schedules, checkins, activity]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};
