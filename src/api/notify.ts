/** Notification delivery (P2-3): preferences, push tokens, templates, delivery log, message to a class. */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export const CHANNELS = ['whatsapp', 'sms', 'email', 'push'] as const;
export type Channel = (typeof CHANNELS)[number];
export const KINDS = [
  'payment_reminder',
  'overdue',
  'receipt',
  'absence_alert',
  'grade_result',
  'report_available',
  'new_assignment',
  'deadline_reminder',
  'exam_reminder',
  'invitation',
  'class_message',
  'daily_summary',
] as const;
export type Kind = (typeof KINDS)[number];
export type DeliveryStatus = 'queued' | 'sending' | 'sent' | 'delivered' | 'failed' | 'skipped';

export interface Pref {
  channel: Channel;
  kind: Kind | '*';
  enabled: boolean;
}
export interface MyPrefs {
  kinds: Kind[];
  prefs: Pref[];
  has_phone: boolean;
  has_email: boolean;
  push_devices: number;
}
export interface TemplateRow {
  kind: Kind;
  lang: 'fr' | 'en' | 'de';
  default: string;
  custom: string | null;
}
export interface DeliveryRow {
  id: string;
  channel: Channel;
  kind: Kind;
  status: DeliveryStatus;
  attempts: number;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
  delivered_at: string | null;
  next_attempt_at: string;
  body: string;
  recipient: string;
}
export interface DeliveryLog {
  counts: Partial<Record<DeliveryStatus, number>>;
  rows: DeliveryRow[];
}

/** Effective switch for a channel and kind: kind row → channel row ('*') → on. Same rule as the server. */
export function isEnabled(prefs: Pref[], channel: Channel, kind: Kind | '*'): boolean {
  const exact = prefs.find((p) => p.channel === channel && p.kind === kind);
  if (exact) return exact.enabled;
  const all = prefs.find((p) => p.channel === channel && p.kind === '*');
  return all ? all.enabled : true;
}

/** Placeholders used in a template body ({{name}} …). */
export function placeholders(body: string): string[] {
  return [...new Set([...body.matchAll(/\{\{([a-z_]+)\}\}/g)].map((m) => m[1]))];
}

/** Custom template check: placeholders must be known for the kind (default template's set plus the common ones). */
export function unknownPlaceholders(body: string, defaultBody: string): string[] {
  const allowed = new Set([...placeholders(defaultBody), 'centre', 'name', 'app']);
  return placeholders(body).filter((p) => !allowed.has(p));
}

export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function getMyPrefs(): Promise<MyPrefs> {
  return unwrap(await supabase.rpc('my_notification_prefs')) as unknown as MyPrefs;
}
export async function setPref(channel: Channel, kind: Kind | '*', enabled: boolean): Promise<void> {
  unwrap(await supabase.rpc('set_notification_pref', { p_channel: channel, p_kind: kind, p_enabled: enabled }));
}
export async function registerPushToken(token: string, platform: 'android' | 'ios' | 'web', device?: string): Promise<void> {
  unwrap(await supabase.rpc('register_push_token', { p_token: token, p_platform: platform, p_device: device }));
}
export async function unregisterPushToken(token: string): Promise<void> {
  unwrap(await supabase.rpc('unregister_push_token', { p_token: token }));
}
export async function listTemplates(centreId: string): Promise<TemplateRow[]> {
  return unwrap(await supabase.rpc('list_notification_templates', { p_centre: centreId })) as unknown as TemplateRow[];
}
export async function saveTemplate(centreId: string, kind: Kind, lang: string, body: string | null): Promise<void> {
  unwrap(await supabase.rpc('save_notification_template', { p_centre: centreId, p_kind: kind, p_lang: lang, p_body: body ?? '' }));
}
export async function previewTemplate(centreId: string, kind: Kind, lang: string, body?: string): Promise<string> {
  return unwrap(await supabase.rpc('preview_notification_template', { p_centre: centreId, p_kind: kind, p_lang: lang, p_body: body })) as string;
}
export async function getDeliveryLog(centreId: string, status: DeliveryStatus | null, limit: number, offset: number): Promise<DeliveryLog> {
  return unwrap(
    await supabase.rpc('notification_log', { p_centre: centreId, p_status: status ?? undefined, p_limit: limit, p_offset: offset }),
  ) as unknown as DeliveryLog;
}
export async function retryDelivery(id: string): Promise<void> {
  unwrap(await supabase.rpc('retry_notification_delivery', { p_id: id }));
}
export async function messageClass(
  classId: string,
  title: string,
  body: string,
  includeParents = false,
): Promise<{ sent: number; parents: number; whatsapp_text: string }> {
  return unwrap(await supabase.rpc('message_class', { p_class: classId, p_title: title, p_body: body, p_include_parents: includeParents })) as unknown as {
    sent: number;
    parents: number;
    whatsapp_text: string;
  };
}
