import { fetchJsonSafe } from './apiUtils';

/**
 * Completely clears application caches:
 * 1. Calls backend /api/cache/clear to reset server memory cache & re-sync from persistent storage
 * 2. Purges window CacheStorage (Service Worker / PWA caches)
 * 3. Clears client-side localStorage cached database snapshots
 * 4. Clears sessionStorage
 * 
 * @param preserveAuth If true, preserves JWT auth token so the user is not logged out
 */
export async function clearAppCache(preserveAuth = true): Promise<{ success: boolean; message: string }> {
  try {
    // 1. Clear server-side cache
    try {
      await fetchJsonSafe<{ success: boolean; message?: string }>('/api/cache/clear', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          ...(localStorage.getItem('token') ? { 'Authorization': `Bearer ${localStorage.getItem('token')}` } : {})
        }
      });
    } catch (serverErr) {
      console.warn('Server cache clear error (non-fatal):', serverErr);
    }

    // 2. Clear browser CacheStorage API
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cacheKeys = await window.caches.keys();
        await Promise.all(cacheKeys.map(key => window.caches.delete(key)));
      } catch (cacheErr) {
        console.warn('CacheStorage deletion error:', cacheErr);
      }
    }

    // 3. Clear client-side local / session storage
    if (typeof window !== 'undefined') {
      try {
        const savedToken = preserveAuth ? localStorage.getItem('token') : null;
        const savedUser = preserveAuth ? localStorage.getItem('user') : null;
        const savedTheme = localStorage.getItem('theme');
        const savedLang = localStorage.getItem('lang');

        // Remove cached db states
        localStorage.removeItem('accounting_last_cached_db');
        localStorage.removeItem('scf_cached_state');
        localStorage.removeItem('g50_declarations_cache');
        localStorage.removeItem('g12_declarations_cache');

        if (!preserveAuth) {
          localStorage.clear();
        } else {
          // Re-set preserved items
          if (savedToken) localStorage.setItem('token', savedToken);
          if (savedUser) localStorage.setItem('user', savedUser);
          if (savedTheme) localStorage.setItem('theme', savedTheme);
          if (savedLang) localStorage.setItem('lang', savedLang);
        }

        sessionStorage.clear();
      } catch (storageErr) {
        console.warn('Storage clear error:', storageErr);
      }
    }

    return {
      success: true,
      message: 'Cache vidé avec succès. La page va être actualisée.'
    };
  } catch (error: any) {
    console.error('Fatal error during clearAppCache:', error);
    return {
      success: false,
      message: error?.message || 'Erreur lors du vidage du cache.'
    };
  }
}
