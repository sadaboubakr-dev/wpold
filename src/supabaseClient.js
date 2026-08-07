import { createClient } from '@supabase/supabase-js';

// ==========================================
// CONFIGURATION SUPABASE
// Remplacez les valeurs ci-dessous par vos propres identifiants Supabase si nécessaire.
// ==========================================

const SUPABASE_URL = "https://vtebnrysnzasnsyoynqf.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_sPIbg218icI_dHC48a3z4w_xiRt8yCv";

// Initialisation et exportation du client Supabase
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
