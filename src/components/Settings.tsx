/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getWilayas, getDairasByWilayaId, getCommunesByWilayaId, getCommunesByDairaId } from 'algeria-locations';
import React, { useState, useEffect, useCallback } from 'react';
import { EnterpriseInfo } from '../types';
import { DEFAULT_ENTERPRISE } from '../defaultData';
import { LEGAL_FORMS, getLegalFormByCode, getLegalFormLabel } from '../utils/legalForms';
import { EXERCICE_YEARS } from '../utils/exerciceUtils';
import { LegalFormSelector } from './LegalFormSelector';
import { Save, RefreshCw, CheckCircle2, ShieldAlert, Settings as SettingsIcon, AlertCircle, Link2, Link2Off, Lock, KeyRound, Trash2, Database, Download, Upload, CloudDownload, CloudUpload, CloudLightning, Copy, UserCheck, UserX, Check, Terminal, Shield, Plus, Building2, ChevronRight, Activity, Smartphone, Eye, EyeOff, FileText, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabaseClient';
import SupabaseStorageManager from './SupabaseStorageManager';
import CloudflareServiceManager from './CloudflareServiceManager';
import ApiDebugLogViewer from './ApiDebugLogViewer';
import { parseJsonSafe } from '../utils/apiUtils';
import { clearAppCache } from '../utils/cacheUtils';

interface SettingsProps {
  enterprise?: EnterpriseInfo;
  onUpdateEnterprise: (info: EnterpriseInfo) => Promise<boolean>;
  onResetDB: () => Promise<boolean>;
}

export default function Settings({ enterprise, onUpdateEnterprise, onResetDB }: SettingsProps) {
  const ent = enterprise || DEFAULT_ENTERPRISE;
  const { user, token, login } = useAuth();
  
  const [nom, setNom] = useState(ent.nom || '');
  const [formeJuridique, setFormeJuridique] = useState(ent.formeJuridique || 'SARL');
  const [adresse, setAdresse] = useState(ent.adresse || '');
  const [wilaya, setWilaya] = useState(ent.wilaya || '');
  const [daira, setDaira] = useState(ent.daira || '');
  const [commune, setCommune] = useState(ent.commune || '');
  const [codesActivite, setCodesActivite] = useState(ent.codesActivite || '');
  const [nif, setNif] = useState(ent.nif || '');
  const [nis, setNis] = useState(ent.nis || '');
  const [rc, setRc] = useState(ent.rc || '');
  const [ai, setAi] = useState(ent.ai || '');
  const [exercice, setExercice] = useState(ent.exercice || new Date().getFullYear().toString());
  const [regime, setRegime] = useState<'REEL' | 'IFU'>(ent.regime || 'REEL');
  const [typeImpots, setTypeImpots] = useState<'IRG' | 'IBS'>(ent.typeImpots || 'IBS');
  const [tauxIbs, setTauxIbs] = useState<19 | 23 | 26>(ent.tauxIbs || 26);
  const [ifuRate, setIfuRate] = useState(ent.ifuRate || 5);

  useEffect(() => {
    if (enterprise) {
      setNom(enterprise.nom || '');
      setFormeJuridique(enterprise.formeJuridique || 'SARL');
      setAdresse(enterprise.adresse || '');
      setWilaya(enterprise.wilaya || '');
      setDaira(enterprise.daira || '');
      setCommune(enterprise.commune || '');
      setCodesActivite(enterprise.codesActivite || '');
      setNif(enterprise.nif || '');
      setNis(enterprise.nis || '');
      setRc(enterprise.rc || '');
      setAi(enterprise.ai || '');
      setExercice(enterprise.exercice || new Date().getFullYear().toString());
      setRegime(enterprise.regime || 'REEL');
      setTypeImpots(enterprise.typeImpots || 'IBS');
      setTauxIbs(enterprise.tauxIbs || 26);
      setIfuRate(enterprise.ifuRate || 5);
      setAllowSignUp(enterprise.allowSignUp !== false);
      setGoogleAuthEnabled(enterprise.googleAuthEnabled !== false);
      setGoogleAuthAutoCreate(enterprise.googleAuthAutoCreate !== false);
      setGoogleAuthDefaultRole(enterprise.googleAuthDefaultRole || 'ADMIN');
    }
  }, [enterprise]);

  // User Signup option
  const [allowSignUp, setAllowSignUp] = useState(ent.allowSignUp !== false);

  // System Google Auth options
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState(ent.googleAuthEnabled !== false);
  const [googleAuthAutoCreate, setGoogleAuthAutoCreate] = useState(ent.googleAuthAutoCreate !== false);
  const [googleAuthDefaultRole, setGoogleAuthDefaultRole] = useState<'ADMIN' | 'ACCOUNTANT' | 'VIEWER'>(ent.googleAuthDefaultRole || 'ADMIN');

  // Personal Google Account linking
  const [isLinking, setIsLinking] = useState(false);
  const [linkSuccess, setLinkSuccess] = useState('');
  const [linkError, setLinkError] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Supabase migration state
  const [supabaseSql, setSupabaseSql] = useState('');
  const [isGeneratingSql, setIsGeneratingSql] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // Confirmation dialog state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });


  // Database connection diagnostics state
  const [dbStatus, setDbStatus] = useState<any>(null);
  const [supabaseClientStatus, setSupabaseClientStatus] = useState<{
    connected: boolean;
    pingMs: number | null;
    error: string | null;
    url: string;
  } | null>(null);
  const [isTestingDb, setIsTestingDb] = useState(false);
  const [testError, setTestError] = useState('');
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleTestDbConnections = React.useCallback(async () => {
    setIsTestingDb(true);
    setTestError('');
    
    // 1. Test Server/Postgres connection
    try {
      const res = await fetch('/api/admin/db-health', {
        headers: { Accept: 'application/json' }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data) {
        setDbStatus(data);
      } else {
        throw new Error(`Erreur serveur : ${res.status}`);
      }
    } catch (err: any) {
      setTestError(err.message || 'Impossible de se connecter au serveur de diagnostics.');
    }

    // 2. Test Supabase Client connection (REST API)
    try {
      const startTime = Date.now();
      const { error: sbError } = await supabase.from('users').select('*', { head: true, count: 'exact' });
      const duration = Date.now() - startTime;
      
      if (sbError && sbError.message === 'fetch failed') {
        setSupabaseClientStatus({
          connected: false,
          pingMs: null,
          error: "Impossible de joindre l'URL du projet Supabase. Vérifiez la clé et l'URL.",
          url: import.meta.env.VITE_SUPABASE_URL || 'https://vtebnrysnzasnsyoynqf.supabase.co'
        });
      } else {
        // Un message PostgREST (ex: permission denied) prouve que l'API est bien accessible
        const isApiReachableError = sbError && (sbError.code === '42P01' || sbError.message?.toLowerCase().includes('permission') || sbError.code === 'PGRST301' || sbError.code === 'PGRST116');
        
        setSupabaseClientStatus({
          connected: true,
          pingMs: duration,
          error: (sbError && !isApiReachableError) ? sbError.message : null,
          url: import.meta.env.VITE_SUPABASE_URL || 'https://vtebnrysnzasnsyoynqf.supabase.co'
        });
      }
    } catch (err: any) {
      setSupabaseClientStatus({
        connected: false,
        pingMs: null,
        error: err.message || 'Erreur client Supabase inattendue',
        url: import.meta.env.VITE_SUPABASE_URL || 'https://vtebnrysnzasnsyoynqf.supabase.co'
      });
    } finally {
      setIsTestingDb(false);
    }
  }, []);

  const handleSyncPush = async () => {
    setIsSyncingSupabase(true);
    setSyncFeedback(null);
    try {
      const res = await fetch('/api/supabase/sync-push', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setSyncFeedback({ type: 'success', message: data.message || 'Données synchronisées avec succès vers Supabase !' });
        await handleTestDbConnections();
      } else {
        throw new Error(data?.error || 'Erreur lors de la synchronisation vers Supabase.');
      }
    } catch (err: any) {
      setSyncFeedback({ type: 'error', message: err.message || 'Échec de la synchronisation vers Supabase.' });
    } finally {
      setIsSyncingSupabase(false);
    }
  };

  const handleSyncPull = async () => {
    setIsSyncingSupabase(true);
    setSyncFeedback(null);
    try {
      const res = await fetch('/api/supabase/sync-pull', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setSyncFeedback({ type: 'success', message: data.message || 'Données rechargées depuis Supabase avec succès !' });
        await handleTestDbConnections();
        try {
          const entRes = await fetch('/api/enterprise');
          const entData = await parseJsonSafe<any>(entRes);
          if (entData) {
            await onUpdateEnterprise(entData);
          }
        } catch (_) {}
      } else {
        throw new Error(data?.error || 'Erreur lors de la récupération depuis Supabase.');
      }
    } catch (err: any) {
      setSyncFeedback({ type: 'error', message: err.message || 'Échec du rechargement depuis Supabase.' });
    } finally {
      setIsSyncingSupabase(false);
    }
  };

  useEffect(() => {
    handleTestDbConnections();
  }, [handleTestDbConnections]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg('');
    setSaveSuccess(false);

    if (nif.length > 0 && nif.length !== 15) {
      setErrorMsg("Le NIF d'une entreprise en Algérie doit être composé d'exactement 15 chiffres.");
      setIsSaving(false);
      return;
    }

    const info: EnterpriseInfo = {
      nom,
      formeJuridique,
      adresse,
      wilaya,
      daira,
      commune,
      codesActivite,
      nif,
      nis,
      rc,
      ai,
      exercice,
      regime,
      typeImpots: regime === 'REEL' ? typeImpots : undefined,
      tauxIbs: regime === 'REEL' && typeImpots === 'IBS' ? tauxIbs : undefined,
      ifuRate: Number(ifuRate) || 5,
      allowSignUp,
      googleAuthEnabled,
      googleAuthAutoCreate,
      googleAuthDefaultRole
    };

    const success = await onUpdateEnterprise(info);
    setIsSaving(false);
    if (success) {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } else {
      setErrorMsg('Erreur lors de la mise à jour des paramètres.');
    }
  };

  const handleReset = () => {
    setConfirmState({
      isOpen: true,
      title: 'Réinitialiser la base SCF',
      message: 'Êtes-vous sûr de vouloir réinitialiser la base de données comptable ? Toutes les écritures, comptes personnalisés et factures de la société active seront écrasés par les données de démonstration d’origine algérienne. Cette action est irréversible.',
      onConfirm: async () => {
        const success = await onResetDB();
        if (success) {
          setSaveSuccess(true);
          setConfirmState(prev => ({ ...prev, isOpen: false }));
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        } else {
          setErrorMsg('Impossible de réinitialiser la base de données.');
        }
      }
    });
  };

  const handleClearCache = () => {
    setConfirmState({
      isOpen: true,
      title: 'Vider le cache',
      message: 'Êtes-vous sûr de vouloir vider le cache de l\'application et du serveur ? Cela va réinitialiser les données en cache et actualiser la page.',
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        try {
          await clearAppCache(true);
          setSaveSuccess(true);
          setTimeout(() => {
            window.location.reload();
          }, 800);
        } catch (e) {
          console.error(e);
          window.location.reload();
        }
      }
    });
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/db/export', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Échec du téléchargement de la sauvegarde.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scf_sauvegarde_${enterprise.nom.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Erreur lors de l'exportation de la sauvegarde.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setConfirmState({
      isOpen: true,
      title: 'Restaurer une sauvegarde',
      message: `Êtes-vous sûr de vouloir restaurer la base de données à partir du fichier "${file.name}" ? Toutes les données actuelles de toutes les sociétés et tous les utilisateurs seront écrasés. Cette action est irréversible.`,
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        setIsImporting(true);
        setErrorMsg('');
        setSaveSuccess(false);

        const formData = new FormData();
        formData.append('file', file);

        try {
          const res = await fetch('/api/db/import', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json'
            },
            body: formData
          });
          const data = await parseJsonSafe<any>(res);
          if (res.ok && data && data.success) {
            setSaveSuccess(true);
            setTimeout(() => {
              window.location.reload();
            }, 1500);
          } else {
            setErrorMsg(data?.error || 'Erreur lors de la restauration de la sauvegarde.');
          }
        } catch (err: any) {
          console.error(err);
          setErrorMsg('Erreur réseau lors de la restauration de la sauvegarde.');
        } finally {
          setIsImporting(false);
          // Reset file input value
          e.target.value = '';
        }
      }
    });
  };

  const handleGenerateSupabaseSql = async () => {
    setIsGeneratingSql(true);
    setErrorMsg('');
    try {
      // Fetch full DB JSON
      const res = await fetch('/api/db/export', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      if (!res.ok) throw new Error('Impossible de récupérer les données comptables locales.');
      const dbData = await parseJsonSafe<any>(res);
      if (!dbData) throw new Error('Format de réponse invalide.');
      
      // Generate SQL script
      const sql = generateSupabaseSQL(dbData, enterprise);
      setSupabaseSql(sql);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Erreur lors de la génération du script SQL Supabase.');
    } finally {
      setIsGeneratingSql(false);
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(supabaseSql);
    setSqlCopied(true);
    setTimeout(() => setSqlCopied(false), 2000);
  };

  const handleDownloadSql = () => {
    const blob = new Blob([supabaseSql], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scf_migration_supabase_${new Date().toISOString().slice(0, 10)}.sql`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-black dark: tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-7 h-7 text-primary" />
          Configuration de l'Entreprise
        </h1>
        <p className="text-sm text-zinc-400 font-medium">
          Modifiez les paramètres juridiques et fiscaux de votre structure pour adapter les déclarations d'impôts G50 et G12.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-4 bg-success/10 text-success rounded-2xl text-xs font-bold border border-success/20 flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Paramètres enregistrés et appliqués avec succès ! La page va s'actualiser.</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-danger/10 text-danger rounded-2xl text-xs font-bold border border-danger/20 flex items-center gap-3 animate-fade-in">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden">
        <div className="p-6 space-y-6">
          <h3 className="text-[10px] font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D] pb-2 border-b border-zinc-800/60">
            Fiche Juridique & Identification Fiscale (Algérie)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Raison Sociale / Dénomination *</label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
              />
            </div>

            <div>
              <LegalFormSelector
                value={formeJuridique}
                onChange={setFormeJuridique}
                required
                showDetailsCard={true}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Adresse Complète du Siège</label>
              <input
                type="text"
                required
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
              />
            </div>

            
        {(() => {
          const wilayasList = getWilayas();
          const selectedWilayaObj = wilayasList.find(w => w.name === wilaya || w.code + ' - ' + w.name === wilaya);
          const dairasList = selectedWilayaObj ? getDairasByWilayaId(selectedWilayaObj.id) : [];
          const selectedDairaObj = dairasList.find(d => d.name === daira);
          const communesList = selectedDairaObj ? getCommunesByDairaId(selectedDairaObj.id) : (selectedWilayaObj ? getCommunesByWilayaId(selectedWilayaObj.id) : []);
          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:col-span-2">
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Wilaya</label>
                <select
                  value={wilaya}
                  onChange={(e) => {
                    setWilaya(e.target.value);
                    setDaira('');
                    setCommune('');
                  }}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une wilaya</option>
                  {wilayasList.map(w => (
                    <option key={w.id} value={w.name} className="text-zinc-900 font-bold">{w.code} - {w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Daïra</label>
                <select
                  value={daira}
                  onChange={(e) => {
                    setDaira(e.target.value);
                    setCommune('');
                  }}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  disabled={!wilaya}
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une daïra</option>
                  {dairasList.map(d => (
                    <option key={d.id} value={d.name} className="text-zinc-900 font-bold">{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Commune</label>
                <select
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  disabled={!wilaya}
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une commune</option>
                  {communesList.map(c => (
                    <option key={c.id} value={c.name} className="text-zinc-900 font-bold">{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          );
        })()}



              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Code(s) d'Activité</label>
                <input
                  type="text"
                  placeholder="Ex. 602231, 602232"
                  value={codesActivite}
                  onChange={(e) => setCodesActivite(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">NIF (Code fiscal - 15 chiffres)</label>
              <input
                type="text"
                required
                value={nif}
                onChange={(e) => setNif(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">NIS (Identification statistique)</label>
              <input
                type="text"
                required
                value={nis}
                onChange={(e) => setNis(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">RC (Registre du Commerce)</label>
              <input
                type="text"
                required
                value={rc}
                onChange={(e) => setRc(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">AI (Article d'Imposition)</label>
              <input
                type="text"
                required
                value={ai}
                onChange={(e) => setAi(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>
          </div>

          <h3 className="text-[10px] font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D] pt-4 pb-2 border-b border-zinc-800/60">
            Régime Fiscal de l'Exercice
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Exercice Comptable</label>
              <select
                required
                value={exercice}
                onChange={(e) => setExercice(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all cursor-pointer"
              >
                {EXERCICE_YEARS.map((y) => (
                  <option key={y} value={y} className="text-zinc-900 font-bold">
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Régime d'Imposition</label>
              <select
                value={regime}
                onChange={(e) => setRegime(e.target.value as any)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
              >
                <option value="REEL" className="text-zinc-900 font-bold">Régime du Réel (G50 Mensuel)</option>
                <option value="IFU" className="text-zinc-900 font-bold">Régime IFU (G12 Annuelle)</option>
              </select>
            </div>

            {regime === 'REEL' && (
              <div className="animate-fade-in">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Type d'Impôts (Bénéfice/Revenu)</label>
                <select
                  value={typeImpots}
                  onChange={(e) => setTypeImpots(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="IBS" className="text-zinc-900 font-bold">IBS (Impôt sur les Bénéfices des Sociétés)</option>
                  <option value="IRG" className="text-zinc-900 font-bold">IRG (Impôt sur le Revenu Global)</option>
                </select>
              </div>
            )}

            {regime === 'REEL' && typeImpots === 'IBS' && (
              <div className="animate-fade-in mt-4">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Taux IBS (%)</label>
                <select
                  value={tauxIbs}
                  onChange={(e) => setTauxIbs(parseInt(e.target.value) as any)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value={19} className="text-zinc-900 font-bold">19% : Production de biens</option>
                  <option value={23} className="text-zinc-900 font-bold">23% : BTPH, tourisme, thermalisme</option>
                  <option value={26} className="text-zinc-900 font-bold">26% : Autres (services, commerce...)</option>
                </select>
              </div>
            )}

            {regime === 'IFU' && (
              <div className="animate-fade-in">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Taux principal IFU (%)</label>
                <select
                  value={ifuRate}
                  onChange={(e) => setIfuRate(parseInt(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="5" className="text-zinc-900 font-bold">5% (Vente & Production)</option>
                  <option value="12" className="text-zinc-900 font-bold">12% (Prestations de Services)</option>
                </select>
              </div>
            )}
          </div>

          {/* Gestion des Inscriptions & Accès */}
          <div className="pt-4 border-t border-zinc-800/60 space-y-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-primary" />
              <h3 className="text-[10px] font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">
                Gestion des Inscriptions Publiques (Sign-up)
              </h3>
            </div>

            <div className="bg-zinc-950/60 border border-zinc-850 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <label htmlFor="allowSignUpToggle" className="text-xs font-bold text-zinc-100 cursor-pointer">
                    Autoriser l'inscription de nouveaux utilisateurs
                  </label>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                    allowSignUp 
                      ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20' 
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {allowSignUp ? 'Inscriptions Actives' : 'Inscriptions Désactivées'}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 font-medium leading-relaxed max-w-2xl">
                  {allowSignUp 
                    ? "Les nouveaux utilisateurs peuvent créer un compte directement depuis la page de connexion." 
                    : "Le bouton de création de compte public est masqué sur la page de connexion. Seuls les comptes existants ou créés par l'administrateur peuvent accéder à l'application."}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    id="allowSignUpToggle"
                    type="checkbox"
                    checked={allowSignUp}
                    onChange={(e) => setAllowSignUp(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Form actions */}
        <div className="bg-zinc-950/50 px-6 py-4.5 flex flex-wrap justify-between items-center gap-3 border-t border-zinc-800/60">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 border border-danger/30 hover:border-danger bg-danger/5 hover:bg-danger/15 text-danger text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Réinitialiser la Base SCF
            </button>
            <button
              type="button"
              onClick={handleClearCache}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 border border-orange-500/30 hover:border-orange-500 bg-orange-500/5 hover:bg-orange-500/15 text-orange-500 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Vider le cache
            </button>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-lg shadow-primary/15 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Enregistrement...' : 'Enregistrer les Paramètres'}
          </button>
        </div>
      </form>


      {/* Test Database Connections Diagnostics */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6 animate-fade-in">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800/60">
          <div className="flex items-center gap-2.5">
            <CloudLightning className="w-5 h-5 text-amber-500 animate-pulse" />
            <h3 className="text-xs font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">
              Diagnostics de Connexions des Bases de Données
            </h3>
          </div>
          <button
            type="button"
            onClick={handleTestDbConnections}
            disabled={isTestingDb}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-black uppercase tracking-wider rounded-lg border border-zinc-700 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTestingDb ? 'animate-spin' : ''}`} />
            {isTestingDb ? 'Vérification...' : 'Lancer le Diagnostic'}
          </button>
        </div>

        <p className="text-xs text-zinc-400 font-medium leading-relaxed">
          Vérifiez l'état de connexion de l'application avec le moteur de base de données principal : **Supabase Admin REST API** (HTTPS / PostgREST) pour la persistance cloud sécurisée et la synchronisation en temps réel.
        </p>

        {testError && (
          <div className="p-4 bg-danger/10 text-danger rounded-2xl text-xs font-bold border border-danger/20 flex items-center gap-3 animate-fade-in">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{testError}</span>
          </div>
        )}

        {syncFeedback && (
          <div className={`p-4 rounded-2xl text-xs font-bold border flex items-center justify-between gap-3 animate-fade-in ${
            syncFeedback.type === 'success' 
              ? 'bg-primary-500/10 text-primary-400 border-primary-500/20' 
              : 'bg-danger/10 text-danger border-danger/20'
          }`}>
            <div className="flex items-center gap-2.5">
              {syncFeedback.type === 'success' ? <Check className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
              <span>{syncFeedback.message}</span>
            </div>
            <button
              onClick={() => setSyncFeedback(null)}
              className="text-xs opacity-75 hover:opacity-100 font-normal underline"
            >
              Fermer
            </button>
          </div>
        )}

        {/* Supabase Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-zinc-950/50 rounded-2xl border border-zinc-800/80">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-primary-500 animate-pulse" />
            <span className="text-xs font-bold text-zinc-300">Supabase Admin REST API</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncPush}
              disabled={isSyncingSupabase || isTestingDb}
              className="px-3 py-1.5 bg-primary-600/20 hover:bg-primary-600/30 text-primary-400 border border-primary-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
              title="Envoyer l'état actuel vers Supabase"
            >
              <Upload className="w-3.5 h-3.5" />
              {isSyncingSupabase ? 'Synchronisation...' : 'Pousser vers Supabase (Push)'}
            </button>

            <button
              type="button"
              onClick={handleSyncPull}
              disabled={isSyncingSupabase || isTestingDb}
              className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
              title="Recharger les données fraîches depuis Supabase"
            >
              <Download className="w-3.5 h-3.5" />
              Recharger depuis Supabase (Pull)
            </button>

            <button
              type="button"
              onClick={handleTestDbConnections}
              disabled={isTestingDb || isSyncingSupabase}
              className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTestingDb ? 'animate-spin' : ''}`} />
              Tester connexion
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Direct TCP/SSL Connection Pool Card (Primary & Standard Architecture) */}
          <div className="p-5 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-emerald-400" />
                  Direct TCP/SSL Connection Pool (PostgreSQL 5432)
                </h4>
                {dbStatus ? (
                  dbStatus?.postgres?.connected ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Connecté ({dbStatus.postgres.pingMs}ms)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-danger/10 text-danger border border-danger/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                      Erreur de connexion
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-zinc-800 text-zinc-500 border border-zinc-700">
                    En attente...
                  </span>
                )}
              </div>

              {dbStatus?.postgres?.error && (
                <div className="p-3 bg-danger/5 border border-danger/10 rounded-xl text-[11px] text-danger/90 font-mono leading-relaxed whitespace-pre-wrap break-all">
                  <strong>Erreur Postgres :</strong> {dbStatus.postgres.error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 text-[11px]">
                <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-900/60 flex items-center justify-between">
                  <div>
                    <span className="text-zinc-500 font-medium block text-[10px]">Architecture Frontend & Backend</span>
                    <span className="text-emerald-400 font-bold font-mono text-[11px] flex items-center gap-1">
                      <CloudLightning className="w-3 h-3 text-emerald-400" />
                      DIRECT_TCP_SSL_POOL (Port 5432)
                    </span>
                  </div>
                  <span className="text-[9px] font-mono bg-emerald-500/10 px-2 py-0.5 rounded text-emerald-400 border border-emerald-500/20">
                    Actif par Défaut
                  </span>
                </div>
                <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-900/60 flex items-center justify-between">
                  <div>
                    <span className="text-zinc-500 font-medium block text-[10px]">Hôte & Protocole</span>
                    <span className="text-zinc-300 font-bold font-mono text-[11px]">{dbStatus?.postgres?.connectionTarget || 'db.vtebnrysnzasnsyoynqf.supabase.co:5432'}</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    SSL Chiffré / Pool: {dbStatus?.postgres?.poolMax || 15}
                  </span>
                </div>
              </div>

              {dbStatus?.postgres?.connected && (
                <div className="space-y-2 pt-1">
                  <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider block">
                    Tables synchronisées (Direct TCP/SSL)
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                    {Object.entries(dbStatus.postgres?.tableCounts || {}).map(([table, count]: any) => (
                      <div key={table} className="flex items-center justify-between p-2 bg-zinc-950/30 rounded-lg border border-zinc-900/30">
                        <span className="text-zinc-500 font-semibold">{table}</span>
                        <span className={`font-black ${count >= 0 ? 'text-zinc-300' : 'text-danger'}`}>
                          {count >= 0 ? `${count} lignes` : 'Non créée'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Direct TCP/SSL Features & Performance Details */}
          <div className="p-5 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  Caractéristiques & Performances TCP/SSL
                </h4>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Haute Disponibilité
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 text-[11px]">
                <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-900/60">
                  <span className="text-zinc-500 font-medium block">Type de Connexion</span>
                  <span className="text-zinc-300 font-bold font-mono text-[11px]">Native PostgreSQL Binary Wire Protocol (TCP Socket + TLS/SSL)</span>
                </div>
                <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-900/60 flex items-center justify-between">
                  <div>
                    <span className="text-zinc-500 font-medium block text-[10px]">Gestion des Transactions</span>
                    <span className="text-emerald-400 font-bold font-mono text-[10px]">ACID / Isolation Complète (BEGIN ... COMMIT)</span>
                  </div>
                  <span className="text-[9px] font-mono bg-emerald-500/10 px-2 py-0.5 rounded text-emerald-400 border border-emerald-500/20">
                    Garanti
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-zinc-950/30 rounded-xl border border-zinc-900/30 text-[11px] text-zinc-400 font-medium space-y-2">
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider block">
                  Avantages du Pool TCP/SSL Direct
                </span>
                <p className="text-zinc-500 leading-relaxed font-medium">
                  Toutes les écritures comptables, factures, comptes et utilisateurs sont exécutés directement sur le serveur PostgreSQL via des sockets TCP chiffrées SSL sans intermédiaire, garantissant une latence minimale et une intégrité transactionnelle totale.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin REST API Client (Supabase) Card */}
        <div className="p-5 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 flex flex-col justify-between gap-4 mt-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <CloudLightning className="w-4 h-4 text-emerald-400" />
                Admin REST API Client (Supabase)
              </h4>
              {dbStatus ? (
                dbStatus?.supabaseApi?.connected ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Connecté ({dbStatus.supabaseApi.pingMs}ms)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-danger/10 text-danger border border-danger/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                    Erreur de connexion
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-zinc-800 text-zinc-500 border border-zinc-700">
                  En attente...
                </span>
              )}
            </div>

            {dbStatus?.supabaseApi?.error && (
              <div className="p-3 bg-danger/5 border border-danger/10 rounded-xl text-[11px] text-danger/90 font-mono leading-relaxed whitespace-pre-wrap break-all">
                <strong>Erreur API :</strong> {dbStatus.supabaseApi.error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-900/60 flex items-center justify-between">
                <div>
                  <span className="text-zinc-500 font-medium block text-[10px]">URL API</span>
                  <span className="text-zinc-300 font-bold font-mono text-[11px] truncate max-w-[200px]">{dbStatus?.supabaseApi?.url || 'N/A'}</span>
                </div>
              </div>
              <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-900/60 flex items-center justify-between">
                <div>
                  <span className="text-zinc-500 font-medium block text-[10px]">Mode d'Authentification</span>
                  <span className="text-emerald-400 font-bold font-mono text-[10px]">{dbStatus?.supabaseApi?.authMode || 'N/A'}</span>
                </div>
              </div>
            </div>

            {dbStatus?.supabaseApi?.connected && (
              <div className="space-y-2 pt-1">
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider block">
                  Synchronisation REST API Client
                </span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px] font-mono">
                  {Object.entries(dbStatus.supabaseApi?.tableCounts || {}).map(([table, count]: any) => (
                    <div key={table} className="flex items-center justify-between p-2 bg-zinc-950/30 rounded-lg border border-zinc-900/30">
                      <span className="text-zinc-500 font-semibold">{table}</span>
                      <span className={`font-black ${count >= 0 ? 'text-zinc-300' : 'text-danger'}`}>
                        {count >= 0 ? `${count} lig.` : 'Erreur'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* API Debug Logs & Telemetry Section */}
      <ApiDebugLogViewer />

      {/* Sauvegarde & Restauration Card */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-800/60">
          <Database className="w-5 h-5 text-primary" />
          <h3 className="text-xs font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">
            Sauvegarde & Restauration de la Base de Données
          </h3>
        </div>

        <p className="text-xs text-zinc-400 font-medium leading-relaxed">
          Exportez l'intégralité de vos sociétés, écritures comptables, factures, comptes et utilisateurs dans un fichier JSON sécurisé pour archivage. Vous pouvez à tout moment restaurer ce fichier pour retrouver vos données à l'état exact de la sauvegarde.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Export card */}
          <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <h4 className="text-xs font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Download className="w-4 h-4 text-primary-500" />
                Exporter une Sauvegarde
              </h4>
              <p className="text-[11px] text-zinc-500 font-medium">
                Générez et téléchargez un fichier de sauvegarde contenant l'intégralité des données de l'application.
              </p>
            </div>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportBackup}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-lg shadow-primary-500/10 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {isExporting ? 'Génération...' : 'Télécharger la Sauvegarde'}
            </button>
          </div>

          {/* Import card */}
          <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <h4 className="text-xs font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-primary" />
                Restaurer une Sauvegarde (Admin)
              </h4>
              <p className="text-[11px] text-zinc-500 font-medium">
                Sélectionnez un fichier de sauvegarde JSON pour écraser la base de données actuelle et restaurer son état.
              </p>
            </div>
            {user?.role === 'ADMIN' ? (
              <label className="relative inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 text-zinc-200 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-50 text-center">
                <Upload className="w-4 h-4" />
                {isImporting ? 'Restauration...' : 'Sélectionner & Restaurer'}
                <input
                  type="file"
                  accept=".json"
                  disabled={isImporting}
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="px-4 py-2.5 bg-zinc-900/60 text-zinc-500 text-[10px] font-black uppercase tracking-wider rounded-xl border border-zinc-850 text-center select-none flex items-center justify-center gap-2">
                <Lock className="w-4 h-4" />
                Réservé aux Administrateurs
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Migration vers Supabase / PostgreSQL */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-800/60">
          <CloudLightning className="w-5 h-5 text-primary" />
          <h3 className="text-xs font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">
            Migration vers Supabase / PostgreSQL (SCF Algérien)
          </h3>
        </div>

        <p className="text-xs text-zinc-400 font-medium leading-relaxed font-sans">
          Exportez l'intégralité de votre base de données locale (entreprises, plan de comptes SCF, écritures et factures comptabilisées) sous forme de script SQL relationnel. Ce script est optimisé pour <strong>Supabase</strong> et n'importe quel serveur <strong>PostgreSQL</strong>.
        </p>

        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 gap-4">
            <div className="space-y-1">
              <h4 className="text-xs font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Database className="w-4 h-4 text-primary" />
                Générer le Script SQL de Migration
              </h4>
              <p className="text-[11px] text-zinc-500 font-medium leading-relaxed font-sans">
                Compile vos données actuelles de démonstration ou de production en requêtes de création et d'insertion PostgreSQL valides.
              </p>
            </div>
            <button
              type="button"
              disabled={isGeneratingSql}
              onClick={handleGenerateSupabaseSql}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-primary hover:bg-primary/90 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-lg shadow-primary/10 transition-all cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isGeneratingSql ? 'animate-spin' : ''}`} />
              {isGeneratingSql ? 'Génération...' : 'Générer le script SQL'}
            </button>
          </div>

          {supabaseSql && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">
                  Script SQL de migration généré avec succès !
                </h4>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-850 hover:bg-zinc-800 text-zinc-200 hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
                  >
                    {sqlCopied ? <CheckCircle2 className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                    {sqlCopied ? 'Copié !' : 'Copier'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSql}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Télécharger (.sql)
                  </button>
                </div>
              </div>

              <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-850 font-mono text-[11px] text-zinc-300 max-h-80 overflow-y-auto whitespace-pre-wrap select-all leading-relaxed">
                {supabaseSql}
              </div>

              {/* Step-by-step instructions */}
              <div className="p-4.5 bg-zinc-950/20 rounded-2xl border border-zinc-850/60 space-y-3.5">
                <h5 className="text-[10px] font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <CloudLightning className="w-4 h-4 text-amber-500" />
                  Comment importer ce script dans Supabase :
                </h5>
                <ol className="list-decimal list-inside text-xs text-zinc-400 font-medium space-y-2.5 leading-relaxed font-sans">
                  <li>
                    Créez un projet ou connectez-vous à votre tableau de bord <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-bold">Supabase</a>.
                  </li>
                  <li>
                    Dans le menu latéral gauche de Supabase, cliquez sur l'onglet <strong>SQL Editor</strong> (icône <span className="font-mono text-zinc-300 bg-zinc-900 px-1 py-0.5 rounded">&gt;_</span>).
                  </li>
                  <li>
                    Cliquez sur <strong>New Query</strong> pour ouvrir une nouvelle page d'écriture SQL.
                  </li>
                  <li>
                    Copiez le script SQL généré ci-dessus et collez-le entièrement dans l'éditeur de Supabase.
                  </li>
                  <li>
                    Cliquez sur le bouton vert <strong>Run</strong> (ou appuyez sur <kbd className="font-mono text-zinc-300 bg-zinc-900 px-1 py-0.5 rounded">Ctrl + Enter</kbd>) en haut ou en bas de l'éditeur pour l'exécuter.
                  </li>
                  <li>
                    <strong>Félicitations !</strong> Vos tables <code className="text-primary font-mono text-[11px] bg-primary/5 px-1 py-0.5 rounded">companies</code>, <code className="text-primary font-mono text-[11px] bg-primary/5 px-1 py-0.5 rounded">comptes</code>, <code className="text-primary font-mono text-[11px] bg-primary/5 px-1 py-0.5 rounded">factures</code> et <code className="text-primary font-mono text-[11px] bg-primary/5 px-1 py-0.5 rounded">ecritures</code> sont maintenant structurées et peuplées avec vos données locales.
                  </li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cloudflare Edge Service Management */}
      <CloudflareServiceManager />

      {/* Supabase Storage Management */}
      <SupabaseStorageManager />

      {/* Confirmation Modal */}
      {confirmState.isOpen && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-danger/10 rounded-xl text-danger shrink-0 border border-danger/20">
                  <AlertCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider">{confirmState.title}</h3>
                  <p className="text-xs text-zinc-400 font-medium leading-relaxed">{confirmState.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-zinc-950 px-6 py-4.5 flex justify-end gap-3 border-t border-zinc-850">
              <button
                type="button"
                onClick={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
                className="px-4.5 py-2.5 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-zinc-300 hover:text-white cursor-pointer transition-all"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmState.onConfirm();
                }}
                className="px-4.5 py-2.5 bg-danger hover:bg-danger/90 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-danger/15 cursor-pointer transition-all"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function generateSupabaseSQL(dbData: any, enterprise: EnterpriseInfo): string {
  let sql = `-- =========================================================\n`;
  sql += `-- SCRIPT DE MIGRATION DE LA BASE SCF VERS SUPABASE / POSTGRESQL\n`;
  sql += `-- Généré le ${new Date().toLocaleString('fr-FR')} (Heure locale)\n`;
  sql += `-- =========================================================\n\n`;

  // Schema creation
  sql += `-- 1. CRÉATION DES TABLES\n\n`;
  sql += `CREATE TABLE IF NOT EXISTS companies (\n`;
  sql += `  id TEXT PRIMARY KEY,\n`;
  sql += `  nom TEXT NOT NULL,\n`;
  sql += `  adresse TEXT,\n`;
  sql += `  wilaya TEXT,\n`;
  sql += `  daira TEXT,\n`;
  sql += `  commune TEXT,\n`;
  sql += `  codes_activite TEXT,\n`;
  sql += `  nif TEXT,\n`;
  sql += `  nis TEXT,\n`;
  sql += `  rc TEXT,\n`;
  sql += `  ai TEXT,\n`;
  sql += `  exercice TEXT,\n`;
  sql += `  regime TEXT,\n`;
  sql += `  type_impots TEXT,\n  taux_ibs NUMERIC,\n`;
  sql += `  ifu_rate NUMERIC,\n`;
  sql += `  allow_signup BOOLEAN,\n`;
  sql += `  google_auth_enabled BOOLEAN,\n`;
  sql += `  google_auth_auto_create BOOLEAN,\n`;
  sql += `  google_auth_default_role TEXT,\n`;
  sql += `  declarations_g50 JSONB,\n`;
  sql += `  declarations_g12 JSONB\n`;
  sql += `);\n\n`;

  sql += `CREATE TABLE IF NOT EXISTS comptes (\n`;
  sql += `  company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,\n`;
  sql += `  numero TEXT NOT NULL,\n`;
  sql += `  libelle TEXT NOT NULL,\n`;
  sql += `  classe INTEGER NOT NULL,\n`;
  sql += `  PRIMARY KEY (company_id, numero)\n`;
  sql += `);\n\n`;

  sql += `CREATE TABLE IF NOT EXISTS factures (\n`;
  sql += `  id TEXT PRIMARY KEY,\n`;
  sql += `  company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,\n`;
  sql += `  numero TEXT NOT NULL,\n`;
  sql += `  type TEXT,\n`;
  sql += `  date DATE,\n`;
  sql += `  tiers_nom TEXT NOT NULL,\n`;
  sql += `  tiers_nif TEXT,\n`;
  sql += `  tiers_nis TEXT,\n`;
  sql += `  tiers_rc TEXT,\n`;
  sql += `  tiers_ai TEXT,\n`;
  sql += `  payment_method TEXT,\n`;
  sql += `  timbre NUMERIC,\n`;
  sql += `  total_ht NUMERIC,\n`;
  sql += `  total_tva NUMERIC,\n`;
  sql += `  total_ttc NUMERIC,\n`;
  sql += `  is_accounted BOOLEAN,\n`;
  sql += `  journal_entry_id TEXT,\n`;
  sql += `  payment_journal_entry_id TEXT,\n`;
  sql += `  items JSONB\n`;
  sql += `);\n\n`;

  sql += `CREATE TABLE IF NOT EXISTS ecritures (\n`;
  sql += `  id TEXT PRIMARY KEY,\n`;
  sql += `  company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,\n`;
  sql += `  date DATE,\n`;
  sql += `  piece_ref TEXT,\n`;
  sql += `  libelle TEXT,\n`;
  sql += `  journal TEXT,\n`;
  sql += `  lignes JSONB\n`;
  sql += `);\n\n`;

  // Helper functions for escaping values
  const escapeStr = (val: string | undefined | null): string => {
    if (val === undefined || val === null) return 'NULL';
    return "'" + val.toString().replace(/'/g, "''") + "'";
  };

  const escapeNum = (val: number | undefined | null): string => {
    if (val === undefined || val === null || isNaN(val)) return 'NULL';
    return val.toString();
  };

  const escapeBool = (val: boolean | undefined | null): string => {
    if (val === undefined || val === null) return 'NULL';
    return val ? 'TRUE' : 'FALSE';
  };

  const escapeJson = (val: any): string => {
    if (!val) return 'NULL';
    return escapeStr(JSON.stringify(val));
  };

  sql += `-- 2. PEUPLEMENT DES DONNÉES\n\n`;

  // Determine active company or all companies
  let companies: { [id: string]: any } = {};
  if (dbData.companies) {
    companies = dbData.companies;
  } else if (dbData.comptes) {
    // Single active company response from demo mode or standard active API
    companies = {
      [dbData.activeCompanyId || 'default']: {
        id: dbData.activeCompanyId || 'default',
        enterprise: dbData.enterprise || enterprise,
        comptes: dbData.comptes || [],
        ecritures: dbData.ecritures || [],
        factures: dbData.factures || []
      }
    };
  }

  if (Object.keys(companies).length > 0) {
    sql += `-- Insertion des entreprises\n`;
    for (const [compId, comp] of Object.entries(companies)) {
      const ent = comp.enterprise;
      sql += `INSERT INTO companies (id, nom, adresse, wilaya, daira, commune, codes_activite, nif, nis, rc, ai, exercice, regime, type_impots, taux_ibs, ifu_rate, allow_signup, google_auth_enabled, google_auth_auto_create, google_auth_default_role, declarations_g50, declarations_g12)\n`;
      sql += `VALUES (\n`;
      sql += `  ${escapeStr(compId)},\n`;
      sql += `  ${escapeStr(ent.nom)},\n`;
      sql += `  ${escapeStr(ent.adresse)},\n`;
      sql += `  ${escapeStr(ent.wilaya)},\n`;
      sql += `  ${escapeStr(ent.daira)},\n`;
      sql += `  ${escapeStr(ent.commune)},\n`;
      sql += `  ${escapeStr(ent.codesActivite)},\n`;
      sql += `  ${escapeStr(ent.nif)},\n`;
      sql += `  ${escapeStr(ent.nis)},\n`;
      sql += `  ${escapeStr(ent.rc)},\n`;
      sql += `  ${escapeStr(ent.ai)},\n`;
      sql += `  ${escapeStr(ent.exercice)},\n`;
      sql += `  ${escapeStr(ent.regime)},\n`;
      sql += `  ${escapeStr(ent.typeImpots)},\n`;
      sql += `  ${escapeNum(ent.tauxIbs)},\n`;
      sql += `  ${escapeNum(ent.ifuRate)},\n`;
      sql += `  ${escapeBool(ent.allowSignUp !== false)},\n`;
      sql += `  ${escapeBool(ent.googleAuthEnabled)},\n`;
      sql += `  ${escapeBool(ent.googleAuthAutoCreate)},\n`;
      sql += `  ${escapeStr(ent.googleAuthDefaultRole)},\n`;
      sql += `  ${escapeJson(comp.declarationsG50 || [])},\n`;
      sql += `  ${escapeJson(comp.declarationsG12 || [])}\n`;
      sql += `) ON CONFLICT (id) DO UPDATE SET\n`;
      sql += `  nom = EXCLUDED.nom,\n`;
      sql += `  adresse = EXCLUDED.adresse,\n`;
      sql += `  wilaya = EXCLUDED.wilaya,\n`;
      sql += `  daira = EXCLUDED.daira,\n`;
      sql += `  commune = EXCLUDED.commune,\n`;
      sql += `  codes_activite = EXCLUDED.codes_activite,\n`;
      sql += `  nif = EXCLUDED.nif,\n`;
      sql += `  nis = EXCLUDED.nis,\n`;
      sql += `  rc = EXCLUDED.rc,\n`;
      sql += `  ai = EXCLUDED.ai,\n`;
      sql += `  exercice = EXCLUDED.exercice,\n`;
      sql += `  regime = EXCLUDED.regime,\n`;
      sql += `  type_impots = EXCLUDED.type_impots,\n`;
      sql += `  taux_ibs = EXCLUDED.taux_ibs,\n`;
      sql += `  ifu_rate = EXCLUDED.ifu_rate,\n`;
      sql += `  allow_signup = EXCLUDED.allow_signup,\n`;
      sql += `  google_auth_enabled = EXCLUDED.google_auth_enabled,\n`;
      sql += `  google_auth_auto_create = EXCLUDED.google_auth_auto_create,\n`;
      sql += `  google_auth_default_role = EXCLUDED.google_auth_default_role,\n`;
      sql += `  declarations_g50 = EXCLUDED.declarations_g50,\n`;
      sql += `  declarations_g12 = EXCLUDED.declarations_g12;\n\n`;

      // Insert accounts (comptes)
      if (comp.comptes && comp.comptes.length > 0) {
        sql += `-- Comptes pour l'entreprise ${ent.nom}\n`;
        const chunks: any[][] = [];
        const chunkSize = 100;
        for (let i = 0; i < comp.comptes.length; i += chunkSize) {
          chunks.push(comp.comptes.slice(i, i + chunkSize));
        }

        for (const chunk of chunks) {
          sql += `INSERT INTO comptes (company_id, numero, libelle, classe) VALUES\n`;
          const values = chunk.map((c: any) => `  (${escapeStr(compId)}, ${escapeStr(c.numero)}, ${escapeStr(c.libelle)}, ${escapeNum(c.classe)})`).join(',\n');
          sql += values + `\nON CONFLICT (company_id, numero) DO UPDATE SET libelle = EXCLUDED.libelle, classe = EXCLUDED.classe;\n\n`;
        }
      }

      // Insert invoices (factures)
      if (comp.factures && comp.factures.length > 0) {
        sql += `-- Factures pour l'entreprise ${ent.nom}\n`;
        for (const f of comp.factures) {
          sql += `INSERT INTO factures (id, company_id, numero, type, date, tiers_nom, tiers_nif, tiers_nis, tiers_rc, tiers_ai, payment_method, timbre, total_ht, total_tva, total_ttc, is_accounted, journal_entry_id, payment_journal_entry_id, items)\n`;
          sql += `VALUES (\n`;
          sql += `  ${escapeStr(f.id)},\n`;
          sql += `  ${escapeStr(compId)},\n`;
          sql += `  ${escapeStr(f.numero)},\n`;
          sql += `  ${escapeStr(f.type)},\n`;
          sql += `  ${escapeStr(f.date)},\n`;
          sql += `  ${escapeStr(f.tiersNom)},\n`;
          sql += `  ${escapeStr(f.tiersNIF)},\n`;
          sql += `  ${escapeStr(f.tiersNIS)},\n`;
          sql += `  ${escapeStr(f.tiersRC)},\n`;
          sql += `  ${escapeStr(f.tiersAI)},\n`;
          sql += `  ${escapeStr(f.paymentMethod)},\n`;
          sql += `  ${escapeNum(f.timbre)},\n`;
          sql += `  ${escapeNum(f.totalHT)},\n`;
          sql += `  ${escapeNum(f.totalTVA)},\n`;
          sql += `  ${escapeNum(f.totalTTC)},\n`;
          sql += `  ${escapeBool(f.isAccounted)},\n`;
          sql += `  ${escapeStr(f.journalEntryId)},\n`;
          sql += `  ${escapeStr(f.paymentJournalEntryId)},\n`;
          sql += `  ${escapeJson(f.items)}\n`;
          sql += `) ON CONFLICT (id) DO UPDATE SET\n`;
          sql += `  numero = EXCLUDED.numero,\n`;
          sql += `  type = EXCLUDED.type,\n`;
          sql += `  date = EXCLUDED.date,\n`;
          sql += `  tiers_nom = EXCLUDED.tiers_nom,\n`;
          sql += `  tiers_nif = EXCLUDED.tiers_nif,\n`;
          sql += `  tiers_nis = EXCLUDED.tiers_nis,\n`;
          sql += `  tiers_rc = EXCLUDED.tiers_rc,\n`;
          sql += `  tiers_ai = EXCLUDED.tiers_ai,\n`;
          sql += `  payment_method = EXCLUDED.payment_method,\n`;
          sql += `  timbre = EXCLUDED.timbre,\n`;
          sql += `  total_ht = EXCLUDED.total_ht,\n`;
          sql += `  total_tva = EXCLUDED.total_tva,\n`;
          sql += `  total_ttc = EXCLUDED.total_ttc,\n`;
          sql += `  is_accounted = EXCLUDED.is_accounted,\n`;
          sql += `  journal_entry_id = EXCLUDED.journal_entry_id,\n`;
          sql += `  payment_journal_entry_id = EXCLUDED.payment_journal_entry_id,\n`;
          sql += `  items = EXCLUDED.items;\n`;
        }
        sql += `\n`;
      }

      // Insert journal entries (ecritures)
      if (comp.ecritures && comp.ecritures.length > 0) {
        sql += `-- Écritures comptables pour l'entreprise ${ent.nom}\n`;
        for (const e of comp.ecritures) {
          sql += `INSERT INTO ecritures (id, company_id, date, piece_ref, libelle, journal, lignes)\n`;
          sql += `VALUES (\n`;
          sql += `  ${escapeStr(e.id)},\n`;
          sql += `  ${escapeStr(compId)},\n`;
          sql += `  ${escapeStr(e.date)},\n`;
          sql += `  ${escapeStr(e.pieceRef)},\n`;
          sql += `  ${escapeStr(e.libelle)},\n`;
          sql += `  ${escapeStr(e.journal)},\n`;
          sql += `  ${escapeJson(e.lignes)}\n`;
          sql += `) ON CONFLICT (id) DO UPDATE SET\n`;
          sql += `  date = EXCLUDED.date,\n`;
          sql += `  piece_ref = EXCLUDED.piece_ref,\n`;
          sql += `  libelle = EXCLUDED.libelle,\n`;
          sql += `  journal = EXCLUDED.journal,\n`;
          sql += `  lignes = EXCLUDED.lignes;\n`;
        }
        sql += `\n`;
      }
    }
  }

  sql += `-- =========================================================\n`;
  sql += `-- FIN DU SCRIPT DE MIGRATION. TOUTES LES DONNÉES SONT CHARGÉES !\n`;
  sql += `-- =========================================================\n`;
  return sql;
}
