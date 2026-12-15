
// ======================================
// KSTORE — SUPABASE CONNECTION
// ======================================

// 1. Project URL (CORRIGIDO)
const SUPABASE_URL = "https://enlkbfuantlvaisjafgk.supabase.co";

// 2. Publishable Key
const SUPABASE_ANON_KEY = "sb_publishable_w78DFYC5I9kzcxupyI2cTQ_f-rtX3mL";

// 3. Criar ligação
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

console.log("KSTORE: Supabase conectado!");
