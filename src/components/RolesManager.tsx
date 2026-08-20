import React, { useState, useEffect } from 'react';
import { CustomRole } from '../types';
import { Shield, Plus, Trash2, Edit2, AlertCircle } from 'lucide-react';
import { parseJsonSafe } from '../utils/apiUtils';

export default function RolesManager() {
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [isCreating, setIsCreating] = useState(false);
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  
  // Available permissions
  const AVAILABLE_PERMS = [
    { id: 'MANAGE_COMPANY', label: 'Gérer les sociétés' },
    { id: 'MANAGE_USERS', label: 'Gérer les utilisateurs' },
    { id: 'MANAGE_ACCOUNTING', label: 'Gestion comptable (saisie, factures)' },
    { id: 'VIEW_REPORTS', label: 'Voir les rapports' },
    { id: '*', label: 'Accès Total' }
  ];
  
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/roles', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setRoles(data.roles);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const url = editingRole ? `/api/roles/${editingRole.id}` : '/api/roles';
      const method = editingRole ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ name, description, permissions: selectedPerms })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setRoles(data.roles);
        setIsCreating(false);
        setEditingRole(null);
        resetForm();
      } else {
        setErrorMsg(data?.error || 'Erreur lors de l\'enregistrement');
      }
    } catch (err) {
      setErrorMsg('Erreur réseau');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce rôle ?')) return;
    try {
      const res = await fetch(`/api/roles/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setRoles(data.roles);
      } else {
        alert(data?.error || 'Erreur lors de la suppression');
      }
    } catch (err) {
      alert('Erreur réseau');
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setSelectedPerms([]);
  };

  const togglePerm = (permId: string) => {
    setSelectedPerms(prev => 
      prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]
    );
  };

  if (loading) return <div className="p-4 text-zinc-500">Chargement des rôles...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          Gestion des Rôles et Permissions
        </h3>
        <button
          onClick={() => {
            if (isCreating || editingRole) {
              setIsCreating(false);
              setEditingRole(null);
            } else {
              resetForm();
              setIsCreating(true);
            }
          }}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors shadow-sm font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          {(isCreating || editingRole) ? 'Annuler' : 'Nouveau Rôle'}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-100 text-red-600 rounded-lg text-sm border border-red-200">
          {errorMsg}
        </div>
      )}

      {(isCreating || editingRole) && (
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm animate-fade-in">
          <h4 className="text-md font-semibold mb-4 text-zinc-800 dark:text-zinc-200">
            {editingRole ? 'Modifier le Rôle' : 'Créer un Rôle'}
          </h4>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#686A6C] dark:text-[#686A6C] mb-1">Nom du rôle</label>
              <input required value={name} onChange={e => setName(e.target.value)} type="text" className="w-full p-2 border border-zinc-300 dark:border-zinc-700 bg-transparent rounded-md text-zinc-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#686A6C] dark:text-[#686A6C] mb-1">Description</label>
              <input value={description} onChange={e => setDescription(e.target.value)} type="text" className="w-full p-2 border border-zinc-300 dark:border-zinc-700 bg-transparent rounded-md text-zinc-900 dark:text-white" />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-[#686A6C] dark:text-[#686A6C] mb-2">Permissions</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AVAILABLE_PERMS.map(p => (
                  <label key={p.id} className="flex items-center gap-2 p-2 border border-zinc-200/80 dark:border-zinc-800/80 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={selectedPerms.includes(p.id)} 
                      onChange={() => togglePerm(p.id)}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-sm text-[#686A6C] dark:text-[#686A6C]">{p.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button type="submit" className="px-6 py-2 bg-primary text-white rounded-md hover:bg-primary/90 font-medium">
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map(r => (
          <div key={r.id} className="p-5 border border-zinc-200/80 dark:border-zinc-800/80 rounded-xl bg-white dark:bg-zinc-900 shadow-sm relative group">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                {r.name}
                {r.isSystem && <span className="text-[10px] uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-500 px-2 py-0.5 rounded-full font-black">Système</span>}
              </h4>
              {!r.isSystem && (
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => {
                    setEditingRole(r);
                    setName(r.name);
                    setDescription(r.description);
                    setSelectedPerms(r.permissions);
                    setIsCreating(false);
                  }} className="text-zinc-400 hover:text-blue-500">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(r.id)} className="text-zinc-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4 h-10">{r.description}</p>
            <div className="space-y-1">
              <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Permissions:</div>
              {r.permissions.map(pId => {
                const pInfo = AVAILABLE_PERMS.find(ap => ap.id === pId);
                return (
                  <div key={pId} className="text-xs inline-block bg-primary/10 text-primary px-2 py-1 rounded-md mr-1 mb-1">
                    {pInfo ? pInfo.label : pId}
                  </div>
                );
              })}
              {r.permissions.length === 0 && <span className="text-xs text-zinc-500">Aucune permission</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
