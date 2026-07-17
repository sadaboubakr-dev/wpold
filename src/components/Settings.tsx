/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getWilayas, getDairasByWilayaId, getCommunesByWilayaId, getCommunesByDairaId } from 'algeria-locations';
import React, { useState, useEffect } from 'react';
import { EnterpriseInfo } from '../types';
import { Save, RefreshCw, CheckCircle2, ShieldAlert, Settings as SettingsIcon, AlertCircle, Link2, Link2Off, Lock, KeyRound, Trash2, Database, Download, Upload, CloudDownload, CloudUpload, CloudLightning, Copy } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { googleSignIn, db } from '../utils/firebaseAuth';
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore';

interface SettingsProps {
  enterprise: EnterpriseInfo;
  onUpdateEnterprise: (info: EnterpriseInfo) => Promise<boolean>;
  onResetDB: () => Promise<boolean>;
}

export default function Settings({ enterprise, onUpdateEnterprise, onResetDB }: SettingsProps) {
  const { user, token, login } = useAuth();
  
  const [nom, setNom] = useState(enterprise.nom);
  const [adresse, setAdresse] = useState(enterprise.adresse);
  const [wilaya, setWilaya] = useState(enterprise.wilaya || '');
  const [daira, setDaira] = useState(enterprise.daira || '');
  const [commune, setCommune] = useState(enterprise.commune || '');
  const [codesActivite, setCodesActivite] = useState(enterprise.codesActivite || '');
  const [nif, setNif] = useState(enterprise.nif);
  const [nis, setNis] = useState(enterprise.nis);
  const [rc, setRc] = useState(enterprise.rc);
  const [ai, setAi] = useState(enterprise.ai);
  const [exercice, setExercice] = useState(enterprise.exercice);
  const [regime, setRegime] = useState<'REEL' | 'IFU'>(enterprise.regime);
  const [ifuRate, setIfuRate] = useState(enterprise.ifuRate);

  // System Google Auth options
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState(enterprise.googleAuthEnabled !== false);
  const [googleAuthAutoCreate, setGoogleAuthAutoCreate] = useState(enterprise.googleAuthAutoCreate !== false);
  const [googleAuthDefaultRole, setGoogleAuthDefaultRole] = useState<'ADMIN' | 'ACCOUNTANT' | 'VIEWER'>(enterprise.googleAuthDefaultRole || 'ADMIN');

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

  // Cloud Backup State
  const [isCloudExporting, setIsCloudExporting] = useState(false);
  const [isCloudImporting, setIsCloudImporting] = useState(false);
  const [isCloudLoading, setIsCloudLoading] = useState(false);
  const [cloudBackups, setCloudBackups] = useState<any[]>([]);

  const loadCloudBackups = React.useCallback(async () => {
    setIsCloudLoading(true);
    try {
      const q = query(collection(db, 'backups'), orderBy('timestamp', 'desc'));
      const querySnapshot = await getDocs(q);
      const backupsList: any[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        backupsList.push({
          id: doc.id,
          filename: data.filename,
          timestamp: data.timestamp,
          size: data.size,
          createdBy: data.createdBy
        });
      });
      setCloudBackups(backupsList);
    } catch (err) {
      console.error("Erreur lors du chargement des sauvegardes Cloud:", err);
    } finally {
      setIsCloudLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadCloudBackups();
    }
  }, [user, loadCloudBackups]);

  const handleCreateCloudBackup = async () => {
    setIsCloudExporting(true);
    setErrorMsg('');
    setSaveSuccess(false);
    try {
      // 1. Get the current database export
      const res = await fetch('/api/db/export', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Impossible de récupérer la base de données actuelle.');
      const backupObj = await res.json();
      const backupString = JSON.stringify(backupObj);

      // 2. Upload to Firestore
      const backupDoc = {
        filename: `scf_sauvegarde_${enterprise.nom.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().slice(0, 10)}.json`,
        timestamp: new Date().toISOString(),
        size: backupString.length,
        data: backupString,
        createdBy: user?.email || 'Admin'
      };

      await addDoc(collection(db, 'backups'), backupDoc);
      
      setSaveSuccess(true);
      await loadCloudBackups();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Erreur lors de la création de la sauvegarde Cloud.");
    } finally {
      setIsCloudExporting(false);
    }
  };

  const handleRestoreCloudBackup = async (backupId: string, filename: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Restaurer une sauvegarde Cloud',
      message: `Êtes-vous sûr de vouloir restaurer la base de données à partir de la sauvegarde Cloud "${filename}" ? Toutes les données actuelles de toutes les sociétés et utilisateurs seront écrasées. Cette action est irréversible.`,
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        setIsCloudImporting(true);
        setErrorMsg('');
        setSaveSuccess(false);

        try {
          // 1. Fetch document from firestore to get the data field
          const q = query(collection(db, 'backups'));
          const querySnapshot = await getDocs(q);
          let backupString = '';
          querySnapshot.forEach((doc) => {
            if (doc.id === backupId) {
              backupString = doc.data().data;
            }
          });

          if (!backupString) {
            throw new Error('Fichier de sauvegarde introuvable dans le Cloud.');
          }

          const parsedObj = JSON.parse(backupString);

          const res = await fetch('/api/db/import-json', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ backupData: parsedObj })
          });
          const data = await res.json();
          if (data.success) {
            setSaveSuccess(true);
            setTimeout(() => {
              window.location.reload();
            }, 1500);
          } else {
            setErrorMsg(data.error || 'Erreur lors de la restauration.');
          }
        } catch (err: any) {
          console.error(err);
          setErrorMsg(err.message || 'Erreur lors de la restauration de la sauvegarde Cloud.');
        } finally {
          setIsCloudImporting(false);
        }
      }
    });
  };

  const handleDeleteCloudBackup = async (backupId: string, filename: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Supprimer une sauvegarde Cloud',
      message: `Êtes-vous sûr de vouloir supprimer définitivement la sauvegarde Cloud "${filename}" ? Cette action est irréversible.`,
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        setErrorMsg('');
        setSaveSuccess(false);

        try {
          await deleteDoc(doc(db, 'backups', backupId));
          setSaveSuccess(true);
          await loadCloudBackups();
        } catch (err: any) {
          console.error(err);
          setErrorMsg("Erreur lors de la suppression de la sauvegarde Cloud.");
        }
      }
    });
  };

  const handleLinkGoogle = async () => {
    setIsLinking(true);
    setLinkSuccess('');
    setLinkError('');
    try {
      const result = await googleSignIn();
      if (!result) {
        throw new Error('La connexion Google a échoué ou a été annulée.');
      }

      const { idToken } = result;

      const res = await fetch('/api/auth/link-google', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ idToken })
      });
      const data = await res.json();
      
      if (data.success) {
        setLinkSuccess('Votre compte Google a été associé avec succès !');
        if (token) {
          login(token, data.user);
        }
      } else {
        setLinkError(data.error || 'Erreur lors de l\'association du compte Google.');
      }
    } catch (err: any) {
      console.error(err);
      setLinkError(err.message || 'Erreur lors de l\'authentification Google.');
    } finally {
      setIsLinking(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    setIsLinking(true);
    setLinkSuccess('');
    setLinkError('');
    try {
      const res = await fetch('/api/auth/unlink-google', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      
      if (data.success) {
        setLinkSuccess('Votre compte Google a été dissocié avec succès.');
        if (token) {
          login(token, data.user);
        }
      } else {
        setLinkError(data.error || 'Erreur lors de la dissociation.');
      }
    } catch (err: any) {
      console.error(err);
      setLinkError('Erreur réseau lors de la dissociation.');
    } finally {
      setIsLinking(false);
    }
  };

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
      ifuRate: Number(ifuRate) || 5,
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
      message: 'Êtes-vous sûr de vouloir vider le cache de l\'application ? Cela peut résoudre certains problèmes d\'affichage, mais rechargera la page.',
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        try {
          if ('caches' in window) {
            const cacheNames = await caches.keys();
            for (const name of cacheNames) {
              await caches.delete(name);
            }
          }
          localStorage.clear();
          sessionStorage.clear();
          window.location.reload();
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
              'Authorization': `Bearer ${token}`
            },
            body: formData
          });
          const data = await res.json();
          if (data.success) {
            setSaveSuccess(true);
            setTimeout(() => {
              window.location.reload();
            }, 1500);
          } else {
            setErrorMsg(data.error || 'Erreur lors de la restauration de la sauvegarde.');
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
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Impossible de récupérer les données comptables locales.');
      const dbData = await res.json();
      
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
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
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

      <form onSubmit={handleSubmit} className="bg-zinc-900/40 backdrop-blur-md rounded-3xl border border-zinc-800/80 shadow-lg overflow-hidden">
        <div className="p-6 space-y-6">
          <h3 className="text-[10px] font-black uppercase tracking-wider text-zinc-400 pb-2 border-b border-zinc-800/60">
            Fiche Juridique & Identification Fiscale (Algérie)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Raison Sociale / Dénomination</label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Adresse Complète du Siège</label>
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
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Wilaya</label>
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
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Daïra</label>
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
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Commune</label>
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
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Code(s) d'Activité</label>
                <input
                  type="text"
                  placeholder="Ex. 602231, 602232"
                  value={codesActivite}
                  onChange={(e) => setCodesActivite(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>
            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">NIF (Code fiscal - 15 chiffres)</label>
              <input
                type="text"
                required
                value={nif}
                onChange={(e) => setNif(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">NIS (Identification statistique)</label>
              <input
                type="text"
                required
                value={nis}
                onChange={(e) => setNis(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">RC (Registre du Commerce)</label>
              <input
                type="text"
                required
                value={rc}
                onChange={(e) => setRc(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">AI (Article d'Imposition)</label>
              <input
                type="text"
                required
                value={ai}
                onChange={(e) => setAi(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>
          </div>

          <h3 className="text-[10px] font-black uppercase tracking-wider text-zinc-400 pt-4 pb-2 border-b border-zinc-800/60">
            Régime Fiscal de l'Exercice
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Exercice Comptable</label>
              <input
                type="text"
                required
                value={exercice}
                onChange={(e) => setExercice(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Régime d'Imposition</label>
              <select
                value={regime}
                onChange={(e) => setRegime(e.target.value as any)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
              >
                <option value="REEL" className="text-zinc-900 font-bold">Régime du Réel (G50 Mensuel)</option>
                <option value="IFU" className="text-zinc-900 font-bold">Régime IFU (G12 Annuelle)</option>
              </select>
            </div>

            {regime === 'IFU' && (
              <div className="animate-fade-in">
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Taux principal IFU (%)</label>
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

          {/* Admin-only system-wide Google Auth settings */}
          {user?.role === 'ADMIN' && (
            <>
              <h3 className="text-[10px] font-black uppercase tracking-wider text-zinc-400 pt-6 pb-2 border-b border-zinc-800/60 flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" />
                Paramètres Système - Authentification Google (Administrateur)
              </h3>

              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60">
                  <div className="space-y-0.5">
                    <label className="text-xs font-black text-zinc-300 uppercase tracking-wider">
                      Autoriser la connexion Google
                    </label>
                    <p className="text-[11px] text-zinc-500 font-medium">
                      Permet aux utilisateurs de se connecter à l'application avec leur compte Google.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={googleAuthEnabled}
                      onChange={(e) => setGoogleAuthEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary peer-checked:after:bg-white"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60">
                  <div className="space-y-0.5">
                    <label className="text-xs font-black text-zinc-300 uppercase tracking-wider">
                      Création automatique de compte
                    </label>
                    <p className="text-[11px] text-zinc-500 font-medium">
                      Crée automatiquement un profil utilisateur lors de la première connexion Google réussie.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={googleAuthAutoCreate}
                      onChange={(e) => setGoogleAuthAutoCreate(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary peer-checked:after:bg-white"></div>
                  </label>
                </div>

                <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="space-y-0.5">
                    <label className="text-xs font-black text-zinc-300 uppercase tracking-wider">
                      Rôle par défaut pour la création
                    </label>
                    <p className="text-[11px] text-zinc-500 font-medium">
                      Rôle attribué aux comptes créés automatiquement via Google.
                    </p>
                  </div>
                  <div>
                    <select
                      value={googleAuthDefaultRole}
                      onChange={(e) => setGoogleAuthDefaultRole(e.target.value as any)}
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                    >
                      <option value="VIEWER" className="text-zinc-400 font-bold bg-zinc-950">Lecteur seul (VIEWER)</option>
                      <option value="ACCOUNTANT" className="text-zinc-400 font-bold bg-zinc-950">Comptable (ACCOUNTANT)</option>
                      <option value="ADMIN" className="text-zinc-400 font-bold bg-zinc-950">Administrateur (ADMIN)</option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}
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

      {/* Personal Google account link */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-3xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-800/60">
          <Link2 className="w-5 h-5 text-primary" />
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300">
            Association de Compte Google Personnel
          </h3>
        </div>

        {linkSuccess && (
          <div className="p-4 bg-success/10 text-success rounded-2xl text-xs font-bold border border-success/20 flex items-center gap-3 animate-fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{linkSuccess}</span>
          </div>
        )}

        {linkError && (
          <div className="p-4 bg-danger/10 text-danger rounded-2xl text-xs font-bold border border-danger/20 flex items-center gap-3 animate-fade-in">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{linkError}</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4.5 bg-zinc-950/40 rounded-2xl border border-zinc-850/60">
          <div className="space-y-1">
            <div className="text-xs font-black text-zinc-300 uppercase tracking-wider">
              Statut de la liaison Google
            </div>
            {user?.googleEmail ? (
              <div className="flex items-center gap-2 text-xs font-bold text-success">
                <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                Associé au compte Google : <span className="font-mono text-[11px] underline">{user.googleEmail}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                <div className="w-2 h-2 rounded-full bg-zinc-600" />
                Non associé à un compte Google
              </div>
            )}
            <p className="text-[11px] text-zinc-500 font-medium">
              L'association vous permet de vous connecter instantanément avec le bouton "Se connecter avec Google" en utilisant cette adresse Google, même si l'email principal de votre profil est différent.
            </p>
          </div>

          <div className="shrink-0">
            {user?.googleEmail ? (
              <button
                type="button"
                onClick={handleUnlinkGoogle}
                disabled={isLinking}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-danger/30 hover:border-danger bg-danger/5 hover:bg-danger/15 text-danger text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                <Link2Off className="w-4 h-4" />
                {isLinking ? 'Dissociation...' : 'Dissocier Google'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLinkGoogle}
                disabled={isLinking}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-lg shadow-blue-500/10 transition-all cursor-pointer disabled:opacity-50"
              >
                <svg className="h-4 w-4 fill-white" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114A5.99 5.99 0 0 1 8 12.5a5.99 5.99 0 0 1 5.99-6.015c1.47 0 2.822.535 3.864 1.417l3.076-3.076C18.997 2.19 16.29 1 13.99 1 7.37 1 2 6.37 2 12.99s5.37 11.99 11.99 11.99c6.6 0 11.99-5.39 11.99-11.99 0-.756-.08-1.5-.235-2.215H12.24Z" />
                </svg>
                {isLinking ? 'Liaison...' : 'Associer mon compte Google'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sauvegarde & Restauration Card */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-3xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-800/60">
          <Database className="w-5 h-5 text-primary" />
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300">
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
                <Download className="w-4 h-4 text-emerald-500" />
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
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/10 transition-all cursor-pointer disabled:opacity-50"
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

      {/* Sauvegarde Cloud (Firebase Firestore) Card */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-3xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-800/60">
          <CloudLightning className="w-5 h-5 text-primary" />
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300">
            Sauvegarde Cloud (Firebase Firestore)
          </h3>
        </div>

        <p className="text-xs text-zinc-400 font-medium leading-relaxed">
          Sécurisez vos données en créant des instantanés directement dans votre base de données cloud Firebase Firestore. Tous les administrateurs peuvent consulter, restaurer ou supprimer ces points de restauration à tout moment.
        </p>

        <div className="flex flex-col gap-4">
          {/* Action button */}
          <div className="flex items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60">
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <CloudUpload className="w-4 h-4 text-primary" />
                Créer un Instantané Cloud
              </h4>
              <p className="text-[11px] text-zinc-500 font-medium">
                Enregistre l'état actuel de toutes les entreprises et écritures dans Firestore.
              </p>
            </div>
            {user?.role === 'ADMIN' ? (
              <button
                type="button"
                disabled={isCloudExporting}
                onClick={handleCreateCloudBackup}
                className="inline-flex items-center justify-center gap-2 px-4.5 py-2.5 bg-primary hover:bg-primary/90 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-lg shadow-primary/10 transition-all cursor-pointer disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                {isCloudExporting ? 'Sauvegarde...' : 'Sauvegarder dans le Cloud'}
              </button>
            ) : (
              <div className="px-4 py-2.5 bg-zinc-900/60 text-zinc-500 text-[10px] font-black uppercase tracking-wider rounded-xl border border-zinc-850 select-none flex items-center gap-1.5">
                <Lock className="w-4 h-4" />
                Admin uniquement
              </div>
            )}
          </div>

          {/* List of Backups */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">
              Points de restauration disponibles ({cloudBackups.length})
            </h4>

            {isCloudLoading ? (
              <div className="flex items-center justify-center py-6 text-xs text-zinc-500 gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                Chargement des sauvegardes Cloud...
              </div>
            ) : cloudBackups.length === 0 ? (
              <div className="text-center py-8 bg-zinc-950/20 border border-dashed border-zinc-850 rounded-2xl text-[11px] text-zinc-500 font-medium">
                Aucun point de restauration trouvé dans Firebase Firestore.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {cloudBackups.map((bk) => (
                  <div key={bk.id} className="p-3 bg-zinc-950/40 rounded-xl border border-zinc-850/40 flex items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 min-w-0">
                      <div className="font-semibold text-zinc-200 truncate" title={bk.filename}>
                        {bk.filename}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-zinc-500 font-medium">
                        <span>Créé le : {new Date(bk.timestamp).toLocaleString('fr-FR')}</span>
                        <span>•</span>
                        <span>Taille : {(bk.size / 1024).toFixed(1)} KB</span>
                        <span>•</span>
                        <span>Par : {bk.createdBy}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {user?.role === 'ADMIN' ? (
                        <>
                          <button
                            type="button"
                            disabled={isCloudImporting}
                            onClick={() => handleRestoreCloudBackup(bk.id, bk.filename)}
                            className="p-2 bg-zinc-800 hover:bg-zinc-750 text-zinc-200 hover:text-white rounded-lg transition-all cursor-pointer"
                            title="Restaurer cet instantané"
                          >
                            <CloudDownload className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCloudBackup(bk.id, bk.filename)}
                            className="p-2 bg-zinc-900 hover:bg-danger/10 text-zinc-500 hover:text-danger rounded-lg transition-all cursor-pointer border border-transparent hover:border-danger/20"
                            title="Supprimer définitivement"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <div className="text-[10px] text-zinc-500 bg-zinc-900/40 px-2.5 py-1 rounded-md border border-zinc-850">
                          Lecture seule
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>


      {/* Migration vers Supabase / PostgreSQL */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-3xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-800/60">
          <CloudLightning className="w-5 h-5 text-primary" />
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300">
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
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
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

      {/* Confirmation Modal */}
      {confirmState.isOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-danger/10 rounded-xl text-danger shrink-0 border border-danger/20">
                  <AlertCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-white uppercase tracking-wider">{confirmState.title}</h3>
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
  sql += `  ifu_rate NUMERIC,\n`;
  sql += `  google_auth_enabled BOOLEAN,\n`;
  sql += `  google_auth_auto_create BOOLEAN,\n`;
  sql += `  google_auth_default_role TEXT\n`;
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
      sql += `INSERT INTO companies (id, nom, adresse, wilaya, daira, commune, codes_activite, nif, nis, rc, ai, exercice, regime, ifu_rate, google_auth_enabled, google_auth_auto_create, google_auth_default_role)\n`;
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
      sql += `  ${escapeNum(ent.ifuRate)},\n`;
      sql += `  ${escapeBool(ent.googleAuthEnabled)},\n`;
      sql += `  ${escapeBool(ent.googleAuthAutoCreate)},\n`;
      sql += `  ${escapeStr(ent.googleAuthDefaultRole)}\n`;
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
      sql += `  ifu_rate = EXCLUDED.ifu_rate,\n`;
      sql += `  google_auth_enabled = EXCLUDED.google_auth_enabled,\n`;
      sql += `  google_auth_auto_create = EXCLUDED.google_auth_auto_create,\n`;
      sql += `  google_auth_default_role = EXCLUDED.google_auth_default_role;\n\n`;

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
