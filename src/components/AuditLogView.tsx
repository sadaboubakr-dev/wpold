import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { History, RotateCcw, AlertTriangle } from 'lucide-react';
import { AuditLog } from '../types';
import { parseJsonSafe } from '../utils/apiUtils';

export default function AuditLogView() {
  const { user, token } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean; message: string; onConfirm: () => void; }>({
    isOpen: false,
    message: '',
    onConfirm: () => {}
  });

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/audit', {
        headers: { 
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      });
      if (res.ok) {
        const data = await parseJsonSafe<any>(res);
        if (data && data.success) {
          setLogs(data.auditLogs || []);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [token]);

  const handleRestore = async (log: AuditLog) => {
    let confirmMessage = "";
    if (log.action === "DELETE") {
      confirmMessage = `Êtes-vous sûr de vouloir restaurer ${log.entityType === 'FACTURE' ? 'la facture' : "l'écriture"} ?`;
    } else if (log.action === "UPDATE") {
      confirmMessage = `Êtes-vous sûr de vouloir annuler la modification de ${log.entityType === 'FACTURE' ? 'la facture' : "l'écriture"} et revenir à son état précédent ?`;
    } else if (log.action === "CREATE") {
      confirmMessage = `Êtes-vous sûr de vouloir supprimer ${log.entityType === 'FACTURE' ? 'la facture' : "l'écriture"} ?`;
    } else {
      confirmMessage = "Êtes-vous sûr de vouloir continuer ?";
    }

    setConfirmDialog({
      isOpen: true,
      message: confirmMessage,
      onConfirm: async () => {
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        setErrorMsg('');
        setSuccessMsg('');
        try {
          const res = await fetch(`/api/audit/${log.id}/restore`, {
            method: 'POST',
            headers: { 
              Authorization: `Bearer ${token}`,
              Accept: 'application/json'
            }
          });
          const data = await parseJsonSafe<any>(res);
          if (res.ok && data && data.success) {
            setSuccessMsg(data.message);
            fetchLogs();
            setTimeout(() => setSuccessMsg(''), 3000);
          } else {
            setErrorMsg(data?.error || "Erreur lors de la restauration.");
            setTimeout(() => setErrorMsg(''), 3000);
          }
        } catch {
          setErrorMsg("Erreur de connexion.");
          setTimeout(() => setErrorMsg(''), 3000);
        }
      }
    });
  };

  const filteredLogs = user?.role === 'ADMIN' ? logs : logs.filter(l => l.userId === user?.id);

  if (loading) return <div className="text-zinc-500 text-sm font-bold animate-pulse p-4">Chargement de l'audit...</div>;

  const renderEntityDetails = (log: AuditLog) => {
    if (!log.newState && !log.previousState) return null;
    
    const state = log.newState || log.previousState;
    if (!state) return null;

    if (log.entityType === 'ECRITURE' && state.lignes) {
      return (
        <div className="mt-2 text-[10px] bg-zinc-950 border border-zinc-800/60 rounded overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-zinc-900">
              <tr>
                <th className="px-2 py-1 text-zinc-500 font-bold uppercase tracking-wider">Compte</th>
                <th className="px-2 py-1 text-zinc-500 font-bold uppercase tracking-wider text-right">Débit</th>
                <th className="px-2 py-1 text-zinc-500 font-bold uppercase tracking-wider text-right">Crédit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {state.lignes.map((l: any, idx: number) => (
                <tr key={idx}>
                  <td className="px-2 py-1 text-zinc-300 font-mono">{l.compteNumero}</td>
                  <td className="px-2 py-1 text-zinc-300 text-right font-mono">{l.debit > 0 ? l.debit.toLocaleString('fr-DZ') : '-'}</td>
                  <td className="px-2 py-1 text-zinc-300 text-right font-mono">{l.credit > 0 ? l.credit.toLocaleString('fr-DZ') : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    
    if (log.entityType === 'FACTURE') {
      return (
        <div className="mt-2 text-[10px] bg-zinc-950 border border-zinc-800/60 rounded p-2 text-zinc-400 space-y-0.5">
          <div><span className="text-zinc-500">Montant TTC:</span> <span className="font-mono text-zinc-300">{state.totalTTC?.toLocaleString('fr-DZ')} DA</span></div>
          <div><span className="text-zinc-500">Tiers:</span> <span className="text-zinc-300 font-bold">{state.tiersNom}</span></div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {confirmDialog.isOpen && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10">
            <h3 className="text-lg font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] mb-2">Confirmation</h3>
            <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
              {confirmDialog.message}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 text-sm font-bold text-zinc-300 hover:text-white transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold rounded-lg transition-colors"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mb-4">
        <History className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-black text-[#686A6C] dark:text-[#686A6C]">Journal d'Audit</h2>
      </div>

      {successMsg && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl mb-4 text-sm font-bold flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          {successMsg}
        </div>
      )}
      
      {errorMsg && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl mb-4 text-sm font-bold flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          {errorMsg}
        </div>
      )}

      {filteredLogs.length === 0 ? (
        <div className="p-8 text-center bg-zinc-900/40 border border-zinc-800/80 rounded-2xl text-zinc-500 font-bold text-sm">
          Aucune modification récente.
        </div>
      ) : (
        <div className="space-y-4">
          {/* Card list for mobile screens */}
          <div className="space-y-3 md:hidden">
            {filteredLogs.map(log => (
              <div key={log.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 font-mono text-[10px]">
                    {new Date(log.timestamp)?.toLocaleString('fr-FR')}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full font-black text-[9px] tracking-widest ${
                    log.action === 'CREATE' ? 'bg-green-500/20 text-green-400' :
                    log.action === 'UPDATE' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {log.action}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-[10px] uppercase font-black tracking-wider text-zinc-500 mb-0.5">Utilisateur</span>
                    <span className="font-bold text-zinc-200">{log.userName}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-black tracking-wider text-zinc-500 mb-0.5">Élément</span>
                    <span className="font-bold text-zinc-300">{log.entityType}</span>
                  </div>
                </div>
                
                <div>
                  <span className="block text-[10px] uppercase font-black tracking-wider text-zinc-500 mb-1">Détails</span>
                  <div className="text-zinc-400 text-xs bg-zinc-950/50 p-2.5 rounded-lg border border-zinc-800/40 leading-relaxed font-medium">
                    <p>{log.details}</p>
                    {renderEntityDetails(log)}
                  </div>
                </div>

                {user?.role === 'ADMIN' && (
                  <div className="pt-2 border-t border-zinc-800/40 flex flex-wrap gap-2 justify-end">
                    {(log.action === 'DELETE' || log.action === 'UPDATE') ? (
                      <button
                        onClick={() => handleRestore(log)}
                        className="flex-1 justify-center px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 text-xs"
                        title="Restaurer l'état précédent"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restaurer
                      </button>
                    ) : (
                      <button
                         onClick={() => handleRestore(log)}
                         className="flex-1 justify-center px-3 py-2 bg-zinc-800 hover:bg-red-900/50 text-red-400 hover:text-red-300 font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 text-xs"
                         title="Supprimer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Supprimer
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Tabular view for desktop and medium screens */}
          <div className="hidden md:block bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-800/50">
                  <th className="px-4 py-3 text-[10px] font-black uppercase text-zinc-400 tracking-wider">Date</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase text-zinc-400 tracking-wider">Utilisateur</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase text-zinc-400 tracking-wider">Action</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase text-zinc-400 tracking-wider">Élément</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase text-zinc-400 tracking-wider">Détails</th>
                  {user?.role === 'ADMIN' && (
                    <th className="px-4 py-3 text-[10px] font-black uppercase text-zinc-400 tracking-wider text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50 text-xs">
                {filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3 text-zinc-300 font-mono">{new Date(log.timestamp)?.toLocaleString('fr-FR')}</td>
                    <td className="px-4 py-3 font-bold text-zinc-200">{log.userName}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full font-black text-[9px] tracking-widest ${
                        log.action === 'CREATE' ? 'bg-green-500/20 text-green-400' :
                        log.action === 'UPDATE' ? 'bg-amber-500/20 text-amber-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-zinc-300">{log.entityType}</td>
                    <td className="px-4 py-3 text-zinc-400">
                      <p>{log.details}</p>
                      {renderEntityDetails(log)}
                    </td>
                    {user?.role === 'ADMIN' && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {(log.action === 'DELETE' || log.action === 'UPDATE') ? (
                            <button
                              onClick={() => handleRestore(log)}
                              className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-lg transition-colors inline-flex items-center gap-1.5"
                              title="Restaurer l'état précédent"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Restaurer
                            </button>
                          ) : (
                            <button
                               onClick={() => handleRestore(log)}
                               className="px-3 py-1.5 bg-zinc-800 hover:bg-red-900/50 text-red-400 hover:text-red-300 font-bold rounded-lg transition-colors inline-flex items-center gap-1.5"
                               title="Supprimer"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Supprimer
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
