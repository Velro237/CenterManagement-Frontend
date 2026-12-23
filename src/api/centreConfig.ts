/**
 * Centre profiles, settings, module switches and materials pack models (P2-2).
 * The server owns the catalogue and validates every value; the helpers here only shape the UI.
 */
import type { TFunction } from 'i18next';

import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export const MODULE_KEYS = [
  'front_desk_payments',
  'teacher_tools',
  'homework',
  'student_app',
  'materials_pack',
  'assessment_plan',
  'parents',
  'reports',
  'contracts',
  'textbooks',
] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export const SETTING_GROUPS = ['courses', 'curriculum', 'assessment', 'fees', 'attendance', 'communication', 'services'] as const;
export type SettingGroup = (typeof SETTING_GROUPS)[number];

export type SettingValue = string | number | boolean | string[] | null;
export interface SettingDef {
  group: SettingGroup;
  key: string;
  type: 'enum' | 'multi' | 'bool' | 'int' | 'text';
  options?: string[];
  min?: number;
  max?: number;
  default: SettingValue;
}
export type CentreConfig = Record<string, SettingValue>;
export interface ConfigChange {
  key: string;
  from: SettingValue;
  to: SettingValue;
}
export type MaterialsModel = 'student_pays' | 'centre_wholesale';
export interface CentreConfigData {
  config: CentreConfig;
  modules: Record<string, boolean>;
  materials_model: MaterialsModel;
  wholesale_price: number | null;
}
export type PresetCode = 'A' | 'B' | 'C' | 'D' | 'E';

/** Setup wizard answers (all optional; plain questions an owner can answer in a minute). */
export interface WizardAnswers {
  students?: number;
  staff?: 'owner_only' | 'few' | 'many';
  tutors?: boolean;
  payment?: 'full' | 'level' | 'monthly' | 'instalments' | 'none';
  book?: string;
  tests?: 'none' | 'final' | 'mid_final' | 'weekly';
  exam_prep?: boolean;
  sites?: number;
  parents?: boolean;
  owner_abroad?: boolean;
}
export interface PresetSuggestion {
  preset: PresetCode;
  config: CentreConfig;
  modules: Record<string, boolean>;
}
export interface MaterialsStatementRow {
  centre_id: string;
  name: string;
  model: MaterialsModel;
  wholesale_price: number;
  passes: number;
  amount_due: number;
  paid: number;
  balance: number;
}

// ---- pure helpers ----------------------------------------------------------------------------
export function groupCatalogue(defs: SettingDef[]): { group: SettingGroup; items: SettingDef[] }[] {
  return SETTING_GROUPS.map((g) => ({ group: g, items: defs.filter((d) => d.group === g) })).filter((g) => g.items.length > 0);
}

export function sameValue(a: SettingValue | undefined, b: SettingValue | undefined): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** Only the keys whose draft value differs from the current one (what the preview will list). */
export function configPatch(current: CentreConfig, draft: CentreConfig): CentreConfig {
  return Object.fromEntries(Object.entries(draft).filter(([k, v]) => !sameValue(current[k], v)));
}

/** Client check before the server validates: returns the first invalid key or null. */
export function invalidSetting(defs: SettingDef[], patch: CentreConfig): string | null {
  for (const [k, v] of Object.entries(patch)) {
    const d = defs.find((x) => x.key === k);
    if (!d) return k;
    if (v === null) continue;
    if (d.type === 'enum' && !d.options?.includes(String(v))) return k;
    if (d.type === 'multi' && (!Array.isArray(v) || v.some((x) => !d.options?.includes(x)))) return k;
    if (d.type === 'bool' && typeof v !== 'boolean') return k;
    if (d.type === 'int' && (typeof v !== 'number' || !Number.isInteger(v) || v < (d.min ?? -Infinity) || v > (d.max ?? Infinity))) return k;
    if (d.type === 'text' && (typeof v !== 'string' || v.length > 120)) return k;
  }
  return null;
}

/** Translation key of a value (enum options and booleans are translated, numbers and text shown as is). */
export function valueText(t: TFunction, def: SettingDef, v: SettingValue | undefined): string {
  if (v === null || v === undefined || (Array.isArray(v) && v.length === 0)) return t('settings.value_none');
  if (def.type === 'bool') return v ? t('common.yes') : t('common.no');
  if (def.type === 'enum') return t(`settings.opt.${def.key}.${String(v)}`);
  if (def.type === 'multi') return (v as string[]).map((x) => t(`settings.opt.${def.key}.${x}`)).join(', ');
  return String(v);
}

export function moduleErrorKey(message: string): string | null {
  const m = /module_disabled: (\w+)/.exec(message);
  return m ? `modules.disabled_error.${m[1]}` : null;
}

// ---- RPCs ------------------------------------------------------------------------------------
/** Settings the backend still carries but no longer uses (rooms are always managed since 2026-12-20). */
const RETIRED_SETTINGS = new Set(['use_rooms']);
export async function getCatalogue(): Promise<SettingDef[]> {
  return (unwrap(await supabase.rpc('settings_catalogue')) as unknown as SettingDef[]).filter((d) => !RETIRED_SETTINGS.has(d.key));
}
export async function getCentreConfig(centreId: string): Promise<CentreConfigData> {
  return unwrap(await supabase.rpc('centre_config', { p_centre: centreId })) as unknown as CentreConfigData;
}
export async function saveCentreConfig(centreId: string, patch: CentreConfig, preview: boolean): Promise<{ changes: ConfigChange[]; config: CentreConfig }> {
  return unwrap(await supabase.rpc('save_centre_config', { p_centre: centreId, p_patch: patch as never, p_preview: preview })) as unknown as {
    changes: ConfigChange[];
    config: CentreConfig;
  };
}
export async function suggestPreset(answers: WizardAnswers): Promise<PresetSuggestion> {
  return unwrap(await supabase.rpc('suggest_preset', { p_answers: answers as never })) as unknown as PresetSuggestion;
}
export async function applyPreset(centreId: string, preset: PresetCode, config: CentreConfig): Promise<{ modules_applied: boolean }> {
  return unwrap(await supabase.rpc('apply_centre_preset', { p_centre: centreId, p_preset: preset, p_config: config as never })) as unknown as {
    modules_applied: boolean;
  };
}
/** Switches only the modules named in the patch; returns what is stored now. */
export async function adminSetModules(
  centreId: string,
  patch: Partial<Record<ModuleKey, boolean>>,
  materialsModel?: MaterialsModel,
  wholesalePrice?: number,
): Promise<Pick<CentreConfigData, 'modules' | 'materials_model' | 'wholesale_price'>> {
  return unwrap(
    await supabase.rpc('admin_set_centre_modules', { p_centre: centreId, p_modules: patch as never, p_materials_model: materialsModel, p_wholesale_price: wholesalePrice }),
  ) as never;
}
export async function allocatePasses(levelId: string, classId: string): Promise<{ allocated: number; skipped: number; amount: number; price_each: number }> {
  return unwrap(await supabase.rpc('allocate_passes', { p_level: levelId, p_class: classId })) as unknown as {
    allocated: number;
    skipped: number;
    amount: number;
    price_each: number;
  };
}
export async function materialsStatement(centreId: string | null, month?: string): Promise<{ month: string; centres: MaterialsStatementRow[] }> {
  return unwrap(await supabase.rpc('materials_statement', { p_centre: centreId ?? undefined, p_month: month })) as unknown as {
    month: string;
    centres: MaterialsStatementRow[];
  };
}
export async function recordMaterialsPayment(centreId: string, month: string, amount: number, method: string, reference?: string): Promise<string> {
  return unwrap(
    await supabase.rpc('admin_record_materials_payment', { p_centre: centreId, p_month: month, p_amount: amount, p_method: method, p_reference: reference }),
  ) as string;
}
export async function setNoSmartphone(studentId: string, centreId: string, value: boolean): Promise<void> {
  unwrap(await supabase.rpc('set_no_smartphone', { p_student: studentId, p_centre: centreId, p_value: value }));
}
