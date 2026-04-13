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
  },
  // Parent accounts for the camera-monitoring feature. Parents may only ever
  // view video for their own linked children (see parentChild / cameraChild).
  {
    id: 'par-jenny',
    name: 'Jenny Wong',
    username: 'jenny',
    password: 'password',
    role: 'parent',
    department: 'Parent',
    title: 'Parent / Guardian',
    createdAt: new Date('2026-04-05').toISOString()
  },
  {
    id: 'par-david',
    name: 'David Lee',
    username: 'david',
    password: 'password',
    role: 'parent',
    department: 'Parent',
    title: 'Parent / Guardian',
    createdAt: new Date('2026-04-06').toISOString()
  }
];

// ---- Parent monitoring (camera video) seed data ----
const hoursAgo = (h) => new Date(Date.now() - h * 3600000).toISOString();

const SEED_CHILDREN = [
  { id: 'ch-mia', name: 'Mia Wong', dob: '2021-04-12', room: 'Room A — Toddlers', status: 'active' },
  { id: 'ch-leo', name: 'Leo Wong', dob: '2019-08-03', room: 'Room B — Preschool', status: 'active' },
  { id: 'ch-sophia', name: 'Sophia Lee', dob: '2020-11-21', room: 'Room B — Preschool', status: 'active' }
];

const SEED_PARENT_CHILD = [
  { id: 'pc-1', parentId: 'par-jenny', childId: 'ch-mia', relationship: 'Mother', status: 'active' },
  { id: 'pc-2', parentId: 'par-jenny', childId: 'ch-leo', relationship: 'Mother', status: 'active' },
  { id: 'pc-3', parentId: 'par-david', childId: 'ch-sophia', relationship: 'Father', status: 'active' }
];

const SEED_CAMERAS = [
  { id: 'cam-room-a', name: 'Room A — Toddlers', location: 'Building 1 · Ground floor', status: 'active', streamSource: 'local-nvr-01' },
  { id: 'cam-room-b', name: 'Room B — Preschool', location: 'Building 1 · Ground floor', status: 'active', streamSource: 'local-nvr-02' },
  { id: 'cam-playground', name: 'Outdoor Playground', location: 'Courtyard', status: 'maintenance', streamSource: 'local-nvr-03' },
  { id: 'cam-nap', name: 'Nap Room', location: 'Building 1 · Quiet wing', status: 'active', streamSource: 'local-nvr-04' }
];

const SEED_CAMERA_CHILD = [
  { id: 'cc-1', cameraId: 'cam-room-a', childId: 'ch-mia', status: 'active' },
  { id: 'cc-2', cameraId: 'cam-playground', childId: 'ch-mia', status: 'active' },
  { id: 'cc-3', cameraId: 'cam-room-b', childId: 'ch-leo', status: 'active' },
  { id: 'cc-4', cameraId: 'cam-nap', childId: 'ch-leo', status: 'active' },
  { id: 'cc-5', cameraId: 'cam-room-b', childId: 'ch-sophia', status: 'active' },
  { id: 'cc-6', cameraId: 'cam-playground', childId: 'ch-sophia', status: 'active' }
];

const SEED_RECORDINGS = [
  { id: 'rec-1', cameraId: 'cam-room-a', childId: 'ch-mia', start: hoursAgo(26), end: hoursAgo(25), durationMin: 60, sizeMb: 742, retentionExpireAt: hoursAgo(-24 * 29) },
  { id: 'rec-2', cameraId: 'cam-room-a', childId: 'ch-mia', start: hoursAgo(7), end: hoursAgo(6), durationMin: 60, sizeMb: 698, retentionExpireAt: hoursAgo(-24 * 29) },
  { id: 'rec-3', cameraId: 'cam-room-b', childId: 'ch-leo', start: hoursAgo(28), end: hoursAgo(27), durationMin: 60, sizeMb: 805, retentionExpireAt: hoursAgo(-24 * 29) },
  { id: 'rec-4', cameraId: 'cam-nap', childId: 'ch-leo', start: hoursAgo(5), end: hoursAgo(4.5), durationMin: 30, sizeMb: 351, retentionExpireAt: hoursAgo(-24 * 29) },
  { id: 'rec-5', cameraId: 'cam-room-b', childId: 'ch-sophia', start: hoursAgo(9), end: hoursAgo(8), durationMin: 60, sizeMb: 770, retentionExpireAt: hoursAgo(-24 * 29) }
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

  // Parent-monitoring data.
  if (!storage.get('children')) storage.set('children', SEED_CHILDREN);
  if (!storage.get('parentChild')) storage.set('parentChild', SEED_PARENT_CHILD);
  if (!storage.get('cameras')) storage.set('cameras', SEED_CAMERAS);
  if (!storage.get('cameraChild')) storage.set('cameraChild', SEED_CAMERA_CHILD);
  if (!storage.get('recordings')) storage.set('recordings', SEED_RECORDINGS);
};

export function DataProvider({ children: appChildren }) {
  const [employees, setEmployees] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [activity, setActivity] = useState([]);
  const [children, setChildren] = useState([]);
  const [parentChild, setParentChild] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [cameraChild, setCameraChild] = useState([]);
  const [recordings, setRecordings] = useState([]);

  useEffect(() => {
    ensureSeed();
    setEmployees(storage.get('employees', []));
    setSchedules(storage.get('schedules', []));
    setCheckins(storage.get('checkins', []));
    setActivity(storage.get('activity', []));
    setChildren(storage.get('children', []));
    setParentChild(storage.get('parentChild', []));
    setCameras(storage.get('cameras', []));
    setCameraChild(storage.get('cameraChild', []));
    setRecordings(storage.get('recordings', []));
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

  // ---- Parent-monitoring admin CRUD (employer only, via the UI) ----
  const addParent = ({ name, username, password = 'password' }) => {
    const created = {
      id: uid(),
      name,
      username: (username || '').toLowerCase(),
      password,
      role: 'parent',
      department: 'Parent',
      title: 'Parent / Guardian',
      createdAt: new Date().toISOString()
    };
    persist('employees', [...employees, created], setEmployees);
    logActivity({ type: 'parent.created', message: `Added parent ${name}` });
    return created;
  };

  const removeParent = (parentId) => {
    persist('employees', employees.filter((e) => e.id !== parentId), setEmployees);
    persist('parentChild', parentChild.filter((l) => l.parentId !== parentId), setParentChild);
    logActivity({ type: 'parent.removed', message: `Removed parent ${parentId}` });
  };

  const addChild = ({ name, room = '', status = 'active' }) => {
    const created = { id: uid(), name, room, status, createdAt: new Date().toISOString() };
    persist('children', [...children, created], setChildren);
    logActivity({ type: 'child.created', message: `Added child ${name}` });
    return created;
  };

  const updateChild = (id, patch) => {
    persist('children', children.map((c) => (c.id === id ? { ...c, ...patch } : c)), setChildren);
    logActivity({ type: 'child.updated', message: `Updated child ${id}` });
  };

  const removeChild = (id) => {
    persist('children', children.filter((c) => c.id !== id), setChildren);
    persist('parentChild', parentChild.filter((l) => l.childId !== id), setParentChild);
    persist('cameraChild', cameraChild.filter((l) => l.childId !== id), setCameraChild);
    logActivity({ type: 'child.removed', message: `Removed child ${id}` });
  };

  const addCamera = ({ name, location = '', status = 'active', streamSource = '' }) => {
    const created = {
      id: uid(),
      name,
      location,
      status,
      streamSource,
      createdAt: new Date().toISOString()
    };
    persist('cameras', [...cameras, created], setCameras);
    logActivity({ type: 'camera.created', message: `Registered camera ${name}` });
    return created;
  };

  const updateCamera = (id, patch) => {
    persist('cameras', cameras.map((c) => (c.id === id ? { ...c, ...patch } : c)), setCameras);
    logActivity({ type: 'camera.updated', message: `Updated camera ${id}` });
  };

  const removeCamera = (id) => {
    persist('cameras', cameras.filter((c) => c.id !== id), setCameras);
    persist('cameraChild', cameraChild.filter((l) => l.cameraId !== id), setCameraChild);
    logActivity({ type: 'camera.removed', message: `Removed camera ${id}` });
  };

  const linkParentChild = (parentId, childId, relationship = 'Guardian') => {
    if (!parentId || !childId) return;
    if (parentChild.some((l) => l.parentId === parentId && l.childId === childId)) return;
    persist(
      'parentChild',
      [...parentChild, { id: uid(), parentId, childId, relationship, status: 'active' }],
      setParentChild
    );
  };

  const unlinkParentChild = (parentId, childId) => {
    persist(
      'parentChild',
      parentChild.filter((l) => !(l.parentId === parentId && l.childId === childId)),
      setParentChild
    );
  };

  const linkCameraChild = (cameraId, childId) => {
    if (!cameraId || !childId) return;
    if (cameraChild.some((l) => l.cameraId === cameraId && l.childId === childId)) return;
    persist(
      'cameraChild',
      [...cameraChild, { id: uid(), cameraId, childId, status: 'active' }],
      setCameraChild
    );
  };

  const unlinkCameraChild = (cameraId, childId) => {
    persist(
      'cameraChild',
      cameraChild.filter((l) => !(l.cameraId === cameraId && l.childId === childId)),
      setCameraChild
    );
  };

  // ---- Parent-monitoring selectors (authorization is enforced here) ----
  const getChildById = (childId) => children.find((c) => c.id === childId) || null;
  const getCameraById = (cameraId) => cameras.find((c) => c.id === cameraId) || null;

  const childrenForParent = (parentId) => {
    const ids = parentChild
      .filter((l) => l.parentId === parentId && l.status === 'active')
      .map((l) => l.childId);
    return children.filter((c) => ids.includes(c.id));
  };

  const camerasForChild = (childId) => {
    const ids = cameraChild
      .filter((l) => l.childId === childId && l.status === 'active')
      .map((l) => l.cameraId);
    return cameras.filter((cam) => ids.includes(cam.id));
  };

  // A parent may only view a camera that is mapped to one of their own children.
  const isParentAuthorizedForCamera = (parentId, cameraId) => {
    const childIds = childrenForParent(parentId).map((c) => c.id);
    return cameraChild.some(
      (l) => l.cameraId === cameraId && childIds.includes(l.childId) && l.status === 'active'
    );
  };

  const recordingsForParent = (parentId, childId = null) => {
    const childIds = childrenForParent(parentId).map((c) => c.id);
    return recordings
      .filter((r) => childIds.includes(r.childId) && (!childId || r.childId === childId))
      .sort((a, b) => new Date(b.start) - new Date(a.start));
  };

  // Append a video-access record to the audit/activity feed.
  const logVideoAccess = ({ parentId, cameraId, childId, action, result }) => {
    const cam = getCameraById(cameraId);
    const child = getChildById(childId);
    logActivity({
      type: 'video.access',
      message: `${action} · ${child?.name ?? 'child'} · ${cam?.name ?? 'camera'} · ${result}`,
      parentId,
      cameraId,
      childId,
      result
    });
  };

  const value = useMemo(
    () => ({
      employees,
      schedules,
      checkins,
      activity,
      children,
      parentChild,
      cameras,
      cameraChild,
      recordings,
      getChildById,
      getCameraById,
      childrenForParent,
      camerasForChild,
      isParentAuthorizedForCamera,
      recordingsForParent,
      logVideoAccess,
      addParent,
      removeParent,
      addChild,
      updateChild,
      removeChild,
      addCamera,
      updateCamera,
      removeCamera,
      linkParentChild,
      unlinkParentChild,
      linkCameraChild,
      unlinkCameraChild,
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
        setChildren(storage.get('children', []));
        setParentChild(storage.get('parentChild', []));
        setCameras(storage.get('cameras', []));
        setCameraChild(storage.get('cameraChild', []));
        setRecordings(storage.get('recordings', []));
      }
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [employees, schedules, checkins, activity, children, parentChild, cameras, cameraChild, recordings]
  );

  return <DataContext.Provider value={value}>{appChildren}</DataContext.Provider>;
}

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};
