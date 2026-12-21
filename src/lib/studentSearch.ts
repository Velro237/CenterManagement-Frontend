/** PostgREST OR expression shared by the directory and student pickers. */
export function studentSearchFilter(search: string): string {
  const name = search.trim().replace(/\s+/g, ' ');
  if (!name) return '';

  const pattern = name.replace(/[\\%_"]/g, (character) =>
    character === '"' ? '\\"' : '\\\\' + character,
  );
  const filters = ['full_name', 'student_number', 'email'].map((column) => `${column}.ilike."%${pattern}%"`);
  if (/^[+0-9\s().-]+$/.test(name)) {
    const digits = name.replace(/\D/g, '');
    if (digits) filters.push(`phone.ilike.%${digits}%`);
  }
  return filters.join(',');
}
