/**
 * Direct TCP/SSL Connection Pool Client
 * Frontend Data Client connecting to the PostgreSQL Direct TCP/SSL Connection Pool
 */

export interface DirectPoolStatus {
  connected: boolean;
  pingMs: number | null;
  connectionTarget: string;
  protocol: string;
  ssl: boolean;
  poolMax: number;
  tables: Record<string, number>;
  error: string | null;
  engine: string;
}

export class DirectPoolDataClient {
  private static instance: DirectPoolDataClient;

  private constructor() {}

  public static getInstance(): DirectPoolDataClient {
    if (!DirectPoolDataClient.instance) {
      DirectPoolDataClient.instance = new DirectPoolDataClient();
    }
    return DirectPoolDataClient.instance;
  }

  /**
   * Check Direct TCP/SSL Connection Pool health and table statistics
   */
  public async getStatus(): Promise<DirectPoolStatus> {
    try {
      const response = await fetch('/api/admin/db-health');
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      const data = await response.json();
      return {
        connected: data.postgres?.connected || false,
        pingMs: data.postgres?.pingMs || null,
        connectionTarget: data.postgres?.connectionTarget || 'db.vtebnrysnzasnsyoynqf.supabase.co:5432',
        protocol: 'TCP / PostgreSQL Native Wire Protocol',
        ssl: true,
        poolMax: data.postgres?.poolMax || 15,
        tables: data.postgres?.tableCounts || {},
        error: data.postgres?.error || null,
        engine: 'DIRECT_TCP_SSL_POOL'
      };
    } catch (err: any) {
      return {
        connected: false,
        pingMs: null,
        connectionTarget: 'db.vtebnrysnzasnsyoynqf.supabase.co:5432',
        protocol: 'TCP / PostgreSQL Native Wire Protocol',
        ssl: true,
        poolMax: 15,
        tables: {},
        error: err.message || 'Direct TCP/SSL Connection Pool unreachable',
        engine: 'DIRECT_TCP_SSL_POOL'
      };
    }
  }

  /**
   * Fetch full state via direct pool backend
   */
  public async fetchFullState(): Promise<any> {
    const response = await fetch('/api/database/full', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch database state: ${response.statusText}`);
    }
    return await response.json();
  }
}

export const directPoolClient = DirectPoolDataClient.getInstance();
