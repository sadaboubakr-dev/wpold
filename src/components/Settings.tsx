/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getWilayas, getDairasByWilayaId, getCommunesByWilayaId, getCommunesByDairaId } from 'algeria-locations';
import React, { useState } from 'react';
import { EnterpriseInfo } from '../types';
import { Save, RefreshCw, CheckCircle2, ShieldAlert, Settings as SettingsIcon, AlertCircle, Link2, Link2Off, Lock, KeyRound, Trash2, Database, Download, Upload } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { googleSignIn } from '../utils/firebaseAuth';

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
