import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Terminal, 
  RefreshCw, 
  Trash2, 
  Copy, 
  Check, 
  Search, 
  Filter, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Server, 
  Shield, 
  Globe, 
  Layers, 
  Database,
  ChevronDown,
  ChevronUp,
  Play,
  Zap,
  Activity
} from 'lucide-react';
import { parseJsonSafe } from '../utils/apiUtils';

export interface ApiLogEntry {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  statusCode: number;
  durationMs: number;
  ip?: string;
  user?: string;
  error?: string;
}

export interface ApiDebugData {
  success: boolean;
  total: number;
  environment: {
    isServerless: boolean;
    platform: string;
    nodeVersion: string;
    hasSupabaseUrl: boolean;
    hasServiceRoleKey: boolean;
    hasJwtSecret: boolean;
    dbFilePath: string;
    timestamp: string;
  };
  logs: ApiLogEntry[];
}

export default function ApiDebugLogViewer() {
  const [debugData, setDebugData] = useState<ApiDebugData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoRefresh, setIsAutoRefresh] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL');
  const [selectedStatusGroup, setSelectedStatusGroup] = useState<string>('ALL');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const fetchDebugLogs = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const res = await fetch('/api/admin/sys-records');
      const data = await parseJsonSafe<ApiDebugData>(res);
      if (res.ok && data) {
        setDebugData(data);
      }
    } catch (err: any) {
      console.error('Error fetching API debug logs:', err);
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  const handleClearLogs = async () => {
    try {
      const res = await fetch('/api/admin/sys-records', { method: 'DELETE' });
      if (res.ok) {
        setDebugData(prev => prev ? { ...prev, total: 0, logs: [] } : null);
      }
    } catch (err: any) {
      console.error('Error clearing debug logs:', err);
    }
  };

  const handleTriggerTestRequest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const start = Date.now();
      const res = await fetch('/api/health');
      const data = await parseJsonSafe<any>(res);
      const elapsed = Date.now() - start;
      setTestResult(`Requête de test réussie (${res.status} OK - ${elapsed}ms)`);
      setTimeout(() => fetchDebugLogs(false), 200);
    } catch (err: any) {
      setTestResult(`Échec test : ${err.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  const handleCopyLogs = () => {
    if (!debugData?.logs) return;
    navigator.clipboard.writeText(JSON.stringify(debugData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Initial fetch
  useEffect(() => {
    fetchDebugLogs(true);
  }, [fetchDebugLogs]);

  // Auto-refresh interval
  useEffect(() => {
    if (!isAutoRefresh) return;
    const interval = setInterval(() => {
      fetchDebugLogs(false);
    }, 3500);
    return () => clearInterval(interval);
  }, [isAutoRefresh, fetchDebugLogs]);

  // Filter logs
  const filteredLogs = useMemo(() => {
    if (!debugData?.logs) return [];
    return debugData.logs.filter(log => {
      // Method filter
      if (selectedMethod !== 'ALL' && log.method !== selectedMethod) {
        return false;
      }
      // Status group filter
      if (selectedStatusGroup === '2XX' && (log.statusCode < 200 || log.statusCode >= 300)) return false;
      if (selectedStatusGroup === '4XX' && (log.statusCode < 400 || log.statusCode >= 500)) return false;
      if (selectedStatusGroup === '5XX' && log.statusCode < 500) return false;
      if (selectedStatusGroup === 'ERRORS' && log.statusCode < 400) return false;

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesUrl = log.url.toLowerCase().includes(query);
        const matchesMethod = log.method.toLowerCase().includes(query);
        const matchesStatus = log.statusCode.toString().includes(query);
        const matchesUser = log.user?.toLowerCase().includes(query);
        const matchesError = log.error?.toLowerCase().includes(query);
        return matchesUrl || matchesMethod || matchesStatus || matchesUser || matchesError;
      }

      return true;
    });
  }, [debugData?.logs, selectedMethod, selectedStatusGroup, searchQuery]);

  const stats = useMemo(() => {
    if (!debugData?.logs || debugData.logs.length === 0) {
      return { total: 0, errors: 0, avgMs: 0, successRate: 100 };
    }
    const total = debugData.logs.length;
    const errors = debugData.logs.filter(l => l.statusCode >= 400).length;
    const totalMs = debugData.logs.reduce((acc, curr) => acc + (curr.durationMs || 0), 0);
    const avgMs = Math.round(totalMs / total);
    const successRate = Math.round(((total - errors) / total) * 100);
    return { total, errors, avgMs, successRate };
  }, [debugData?.logs]);

  const getMethodBadgeClass = (method: string) => {
    switch (method.toUpperCase()) {
      case 'GET':
        return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
      case 'POST':
        return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      case 'PUT':
      case 'PATCH':
        return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
      case 'DELETE':
        return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
      default:
        return 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30';
    }
  };

  const getStatusBadgeClass = (status: number) => {
    if (status >= 200 && status < 300) {
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    }
    if (status >= 300 && status < 400) {
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
    }
    if (status >= 400 && status < 500) {
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
    }
    return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
  };

  return (
    <div id="api-debug-log-section" className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/60">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20 text-primary">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">
                Journal & Débogage des Requêtes API (API Debug Log)
              </h3>
              <span className="text-[9px] font-mono bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 font-bold">
                Temps Réel
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
              Inspectez en direct les appels API, codes HTTP, latences et traces d'erreurs du serveur backend.
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTriggerTestRequest}
            disabled={isTesting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-200 text-[10px] font-black uppercase tracking-wider rounded-xl border border-zinc-700 transition-all cursor-pointer disabled:opacity-50"
            title="Envoyer un ping de test API"
          >
            <Play className={`w-3 h-3 text-emerald-400 ${isTesting ? 'animate-spin' : ''}`} />
            {isTesting ? 'Ping...' : 'Test API'}
          </button>

          <button
            type="button"
            onClick={() => setIsAutoRefresh(prev => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-xl border transition-all cursor-pointer ${
              isAutoRefresh 
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' 
                : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-400 border-zinc-700'
            }`}
            title="Activer/Désactiver l'actualisation automatique"
          >
            <Activity className={`w-3 h-3 ${isAutoRefresh ? 'animate-pulse text-emerald-400' : ''}`} />
            {isAutoRefresh ? 'Auto (3.5s)' : 'Auto OFF'}
          </button>

          <button
            type="button"
            onClick={() => fetchDebugLogs(true)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-200 text-[10px] font-black uppercase tracking-wider rounded-xl border border-zinc-700 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>

          <button
            type="button"
            onClick={handleCopyLogs}
            disabled={!debugData?.logs?.length}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-200 text-[10px] font-black uppercase tracking-wider rounded-xl border border-zinc-700 transition-all cursor-pointer disabled:opacity-50"
            title="Copier les logs au format JSON"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copié !' : 'Copier JSON'}
          </button>

          <button
            type="button"
            onClick={handleClearLogs}
            disabled={!debugData?.logs?.length}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[10px] font-black uppercase tracking-wider rounded-xl border border-rose-500/20 transition-all cursor-pointer disabled:opacity-50"
            title="Effacer l'historique des requêtes"
          >
            <Trash2 className="w-3 h-3" />
            Effacer
          </button>
        </div>
      </div>

      {testResult && (
        <div className="p-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-xs font-mono flex items-center justify-between text-zinc-300 animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{testResult}</span>
          </div>
          <button onClick={() => setTestResult(null)} className="text-[10px] text-zinc-500 hover:text-zinc-300">
            Fermer
          </button>
        </div>
      )}

      {/* Top Telemetry KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-zinc-950/60 rounded-xl border border-zinc-850/60">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-sky-400" />
            Total Requêtes
          </span>
          <span className="text-xl font-black font-mono text-zinc-100">
            {stats.total}
          </span>
        </div>

        <div className="p-3.5 bg-zinc-950/60 rounded-xl border border-zinc-850/60">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Latence Moyenne
          </span>
          <span className="text-xl font-black font-mono text-amber-400">
            {stats.avgMs} ms
          </span>
        </div>

        <div className="p-3.5 bg-zinc-950/60 rounded-xl border border-zinc-850/60">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Taux de Succès
          </span>
          <span className="text-xl font-black font-mono text-emerald-400">
            {stats.successRate}%
          </span>
        </div>

        <div className="p-3.5 bg-zinc-950/60 rounded-xl border border-zinc-850/60">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
            Erreurs HTTP (4xx/5xx)
          </span>
          <span className={`text-xl font-black font-mono ${stats.errors > 0 ? 'text-rose-400' : 'text-zinc-400'}`}>
            {stats.errors}
          </span>
        </div>
      </div>

      {/* Environment Info Banner */}
      {debugData?.environment && (
        <div className="p-3.5 bg-zinc-950/40 rounded-xl border border-zinc-850/60 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-primary" />
            <span>Plateforme :</span>
            <strong className="text-zinc-200">{debugData.environment.platform}</strong>
          </div>
          <div className="flex items-center gap-2">
            <span>Node :</span>
            <strong className="text-zinc-200">{debugData.environment.nodeVersion}</strong>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>Service Role Key :</span>
            <strong className={debugData.environment.hasServiceRoleKey ? 'text-emerald-400' : 'text-amber-400'}>
              {debugData.environment.hasServiceRoleKey ? 'Configurée' : 'Non détectée'}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-sky-400" />
            <span>Supabase URL :</span>
            <strong className={debugData.environment.hasSupabaseUrl ? 'text-sky-400' : 'text-rose-400'}>
              {debugData.environment.hasSupabaseUrl ? 'Connecté' : 'Manquant'}
            </strong>
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrer par URL, statut, méthode ou utilisateur..."
            className="w-full bg-zinc-950/70 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-primary transition-all font-mono"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500 hover:text-zinc-300 font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {/* Method filter chips */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'GET', 'POST', 'PUT', 'DELETE'].map((m) => (
            <button
              key={m}
              onClick={() => setSelectedMethod(m)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase font-mono tracking-wider transition-all cursor-pointer ${
                selectedMethod === m
                  ? 'bg-zinc-200 text-zinc-900 shadow-sm'
                  : 'bg-zinc-950/50 text-zinc-400 hover:text-zinc-200 border border-zinc-800/80'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Status filter chips */}
        <div className="flex items-center gap-1">
          {[
            { id: 'ALL', label: 'Tous' },
            { id: '2XX', label: '2xx Succès' },
            { id: 'ERRORS', label: 'Erreurs' }
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedStatusGroup(s.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                selectedStatusGroup === s.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-zinc-950/50 text-zinc-400 hover:text-zinc-200 border border-zinc-800/80'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Log Entries List */}
      <div className="space-y-2">
        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center bg-zinc-950/30 rounded-2xl border border-zinc-850/50 text-zinc-500 text-xs font-mono space-y-2">
            <Terminal className="w-8 h-8 mx-auto text-zinc-600 opacity-50" />
            <p>Aucune requête enregistrée correspondant aux filtres.</p>
            <button
              type="button"
              onClick={handleTriggerTestRequest}
              className="text-primary hover:underline text-xs font-bold inline-block"
            >
              Générer une requête de test
            </button>
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto space-y-1.5 pr-1 font-mono text-xs">
            {filteredLogs.map((log) => {
              const isExpanded = expandedLogId === log.id;
              return (
                <div
                  key={log.id}
                  className="bg-zinc-950/70 border border-zinc-850/70 hover:border-zinc-700/80 rounded-xl p-2.5 transition-all"
                >
                  <div 
                    onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                    className="flex items-center justify-between gap-3 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      {/* Method Badge */}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border shrink-0 ${getMethodBadgeClass(log.method)}`}>
                        {log.method}
                      </span>

                      {/* Status Badge */}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black border shrink-0 ${getStatusBadgeClass(log.statusCode)}`}>
                        {log.statusCode}
                      </span>

                      {/* URL */}
                      <span className="text-zinc-200 font-semibold truncate text-[11px]" title={log.url}>
                        {log.url}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {/* Duration */}
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${
                        log.durationMs < 100 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : log.durationMs < 400 
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}>
                        {log.durationMs}ms
                      </span>

                      {/* Time */}
                      <span className="text-[10px] text-zinc-500 hidden sm:inline">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>

                      {/* Expand indicator */}
                      <span className="text-zinc-500">
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-zinc-850 text-[11px] space-y-2 text-zinc-400 animate-fade-in">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800">
                        <div>
                          <span className="text-zinc-500 block text-[10px]">Horodatage complet :</span>
                          <span className="text-zinc-200">{new Date(log.timestamp).toISOString()}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block text-[10px]">Identifiant utilisateur / Auth :</span>
                          <span className="text-zinc-200">{log.user || 'Anonyme / Public'}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block text-[10px]">Adresse IP client :</span>
                          <span className="text-zinc-200">{log.ip || '127.0.0.1'}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block text-[10px]">Durée de traitement :</span>
                          <span className="text-zinc-200">{log.durationMs} millisecondes</span>
                        </div>
                      </div>

                      {log.error && (
                        <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-xs">
                          <strong>Détail de l'erreur :</strong> {log.error}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
