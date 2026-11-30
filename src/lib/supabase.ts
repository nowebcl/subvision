import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

let isSupabaseOffline = false;

/**
 * Fetch resiliente con circuit-breaker:
 * Si el dominio de Supabase no resuelve DNS o está pausado, evita bloquear la UI
 * y previene rechazos no controlados (Unhandled rejections) en extensiones del navegador.
 */
const resilientSupabaseFetch: typeof fetch = async (input, init) => {
  if (isSupabaseOffline) {
    return new Response(
      JSON.stringify({ message: 'Supabase modo local activo', data: [] }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const response = await window.fetch(input, {
      ...init,
      signal: init?.signal || controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch {
    isSupabaseOffline = true;
    return new Response(
      JSON.stringify({ message: 'Supabase offline — operando con persistencia local', data: [] }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    },
    global: {
      fetch: resilientSupabaseFetch
    }
  }
);
