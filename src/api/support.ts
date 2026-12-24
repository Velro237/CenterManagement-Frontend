import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

// Support tickets between a centre and the platform. Only functions reach the tables.

export const TICKET_CATEGORIES = ['question', 'problem', 'billing', 'access', 'request'] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];
export const TICKET_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];
export const TICKET_STATUSES = ['open', 'in_progress', 'waiting', 'solved', 'closed'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface Ticket {
  id: string;
  number: number;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  centre_id: string;
  centre_name: string;
  requester: string;
  assignee_id: string | null;
  assignee: string | null;
  created_at: string;
  last_message_at: string;
  last_from_platform: boolean;
}
export interface TicketThread extends Ticket {
  side: 'platform' | 'centre';
  team: { id: string; name: string }[] | null;
  messages: { id: string; author: string; from_platform: boolean; internal: boolean; body: string; created_at: string }[];
}

const rpc = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => unwrap(await supabase.rpc(fn as never, args as never)) as unknown as T;

export const openTicket = (centreId: string, p: { subject: string; body: string; category: TicketCategory; priority: TicketPriority }) =>
  rpc<string>('support_open', { p_centre: centreId, p_subject: p.subject.trim(), p_body: p.body.trim(), p_category: p.category, p_priority: p.priority });
export const centreTickets = (centreId: string) => rpc<Ticket[]>('support_list', { p_centre: centreId });
export const ticketThread = (id: string) => rpc<TicketThread>('support_thread', { p_ticket: id });
export const replyTicket = (id: string, body: string, internal = false) => rpc<void>('support_reply', { p_ticket: id, p_body: body.trim(), p_internal: internal });
export const closeTicket = (id: string) => rpc<void>('support_close', { p_ticket: id });
export const adminTickets = () => rpc<Ticket[]>('admin_support_tickets', {});
export const adminUpdateTicket = (id: string, p: { status?: TicketStatus; priority?: TicketPriority; assignee?: string }) =>
  rpc<void>('admin_support_update', { p_ticket: id, p_status: p.status ?? null, p_priority: p.priority ?? null, p_assignee: p.assignee ?? null });
