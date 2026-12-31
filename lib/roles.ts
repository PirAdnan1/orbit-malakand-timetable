export type Session = { uid: number; email: string; name: string; role: 'admin' | 'coord' | 'teacher' | 'mgmt'; teacherId: string | null; coordSections: string[] };
export const ROLE_NAMES: Record<string, string> = { admin: 'Super Admin', coord: 'Section Coordinator', teacher: 'Teacher', mgmt: 'Management' };
export const ROLE_PAGES: Record<string, string[] | '*'> = {
  admin: '*',
  coord: ['dashboard', 'bell-timing', 'class-views', 'editor', 'clashes', 'print'],
  teacher: ['teacher-tt', 'bell-timing', 'print'],
  mgmt: ['dashboard', 'bell-timing', 'class-views', 'workload', 'reports', 'approval', 'print'],
};
