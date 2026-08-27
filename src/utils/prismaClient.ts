/**
 * Client-side Prisma ORM Data Service Provider
 * Provides unified, type-safe data access conforming to the Prisma Schema
 * communicating securely with the backend Prisma engine.
 */

import { Compte, Ecriture, Facture, EnterpriseInfo, User, AuditLog, SaaSPlatformSettings } from '../types';

export interface PrismaDatabaseStatus {
  connected: boolean;
  pingMs: number | null;
  tables: Record<string, number>;
  error: string | null;
  engine: string;
}

export class PrismaDataClient {
  private static instance: PrismaDataClient;

  private constructor() {}

  public static getInstance(): PrismaDataClient {
    if (!PrismaDataClient.instance) {
      PrismaDataClient.instance = new PrismaDataClient();
    }
    return PrismaDataClient.instance;
  }

  /**
   * Check Prisma & PostgreSQL health and table statistics
   */
  public async getStatus(): Promise<PrismaDatabaseStatus> {
    try {
      const response = await fetch('/api/admin/db-health');
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      const data = await response.json();
      return {
        connected: data.prisma?.connected || data.postgres?.connected || false,
        pingMs: data.prisma?.pingMs || data.postgres?.pingMs || null,
        tables: data.prisma?.tableCounts || data.postgres?.tableCounts || {},
        error: data.prisma?.error || data.postgres?.error || null,
        engine: 'PRISMA_ORM_V7'
      };
    } catch (err: any) {
      return {
        connected: false,
        pingMs: null,
        tables: {},
        error: err.message || 'Prisma client connection failed',
        engine: 'PRISMA_ORM_V7'
      };
    }
  }

  /**
   * Fetch full state synchronised via backend Prisma ORM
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

export const prismaClient = PrismaDataClient.getInstance();
