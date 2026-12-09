import { createClient } from '@supabase/supabase-js';
import { FullGymBackupData } from '../utils/excel';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

export const isSupabaseConfigured = (customUrl?: string, customKey?: string) => {
  const u = (customUrl || supabaseUrl).trim();
  const k = (customKey || supabaseAnonKey).trim();
  return Boolean(u && k && u.startsWith('http'));
};

/**
 * Uploads full gym data to Supabase PostgreSQL tables (only when online & configured).
 * NEVER blocks or throws unhandled errors when offline.
 */
export const syncFullDataToSupabase = async (
  data: FullGymBackupData,
  customUrl?: string,
  customKey?: string
): Promise<{
  success: boolean;
  offline?: boolean;
  tableStatus: 'synced_tables' | 'offline' | 'not_configured' | 'error';
  error?: string;
}> => {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { success: false, offline: true, tableStatus: 'offline', error: 'Sin conexión a internet' };
  }

  const u = (customUrl || supabaseUrl).trim();
  const k = (customKey || supabaseAnonKey).trim();
  if (!isSupabaseConfigured(u, k)) {
    return {
      success: false,
      tableStatus: 'not_configured',
      error: 'Credenciales de nube no configuradas',
    };
  }

  try {
    const client = createClient(u, k, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Tiempo de espera agotado conectando a la nube')), 6000)
    );

    const backupRecord = {
      id: `SNP-${Date.now()}`,
      timestamp: new Date().toISOString(),
      members_count: data.members.length,
      transactions_count: data.transactions.length,
      checkins_count: data.checkIns.length,
      products_count: data.products.length,
      file_size_bytes: new Blob([JSON.stringify(data)]).size,
      payload: data,
      status: 'Completado',
    };

    const backupRes = await Promise.race([
      client.from('gym_backups').insert([backupRecord]),
      timeoutPromise,
    ]);

    if (backupRes.error) {
      return {
        success: false,
        tableStatus: 'error',
        error: backupRes.error.message,
      };
    }

    if (data.members.length > 0) {
      const formattedMembers = data.members.map(m => ({
        id: m.id,
        document_id: m.documentId || '',
        name: m.name,
        phone: m.phone || '',
        email: m.email || '',
        gender: m.gender,
        plan_type: m.planType,
        status: m.status,
        start_date: m.startDate,
        end_date: m.endDate,
        total_credits: m.totalCredits ?? null,
        remaining_credits: m.remainingCredits ?? null,
        emergency_contact: m.emergencyContact ?? null,
        notes: m.notes ?? null,
        created_at: m.createdAt,
        last_check_in: m.lastCheckIn ?? null,
      }));
      await client.from('members').upsert(formattedMembers);
    }

    if (data.products.length > 0) {
      const formattedProducts = data.products.map(p => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        price: p.price,
        cost: p.cost,
        stock: p.stock,
        min_stock: p.minStock,
        image: p.image ?? null,
      }));
      await client.from('products').upsert(formattedProducts);
    }

    return {
      success: true,
      tableStatus: 'synced_tables',
    };
  } catch (err: any) {
    return {
      success: false,
      offline: typeof navigator !== 'undefined' && !navigator.onLine,
      tableStatus: 'error',
      error: err?.message || String(err),
    };
  }
};
