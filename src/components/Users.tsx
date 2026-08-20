import React, { useState, useEffect } from 'react';
import { User, UserRole, CustomRole } from '../types';
import RolesManager from './RolesManager';
import { Users as UsersIcon, Plus, Trash2, Shield, User as UserLogo, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { parseJsonSafe } from '../utils/apiUtils';

export default function Users() {
  const [usersList, setUsersList] = useState<User[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const [availableRoles, setAvailableRoles] = useState<CustomRole[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { token, user: currentUser } = useAuth();

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ACCOUNTANT');

  // Confirmation modal state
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

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data && data.success) {
        setUsersList(data.users);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchAvailableRoles();
  }, [currentUser]);

  const fetchAvailableRoles = async () => {
    try {
      const res = await fetch('/api/roles', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        let filteredRoles = data.roles;
        
        // Seul un Super Administrateur peut voir et assigner le rôle SUPER_ADMIN
        if (currentUser?.role !== 'SUPER_ADMIN') {
          filteredRoles = filteredRoles.filter((r: any) => r.id !== 'SUPER_ADMIN' && r.id !== 'ADMIN');
        }
        setAvailableRoles(filteredRoles);
      }
    } catch (e) {
      console.error(e);
    }
  };
  

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, email, password, role })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data && data.success) {
        setUsersList(data.users);
        setIsCreating(false);
        setName(''); setEmail(''); setPassword(''); setRole('ACCOUNTANT');
      } else {
        alert(data?.error || 'Erreur lors de la création');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = (id: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Supprimer l\'utilisateur',
      message: 'Voulez-vous vraiment supprimer cet utilisateur ? Cette action est irréversible.',
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        try {
          const res = await fetch(`/api/users/${id}`, {
            method: 'DELETE',
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json'
            }
          });
          const data = await parseJsonSafe<any>(res);
          if (res.ok && data && data.success) {
            setUsersList(data.users);
          } else {
            alert(data?.error || 'Erreur lors de la suppression');
          }
        } catch (e) {
          console.error(e);
        }
      }
    });
  };

  const handleUpdateRole = async (id: string, newRole: UserRole) => {
    try {
      const res = await fetch(`/api/users/${id}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data && data.success) {
        setUsersList(data.users);
      } else {
        alert(data?.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (currentUser?.role !== 'ADMIN' && currentUser?.role !== 'SUPER_ADMIN') {
    return (
      <div className="p-6 text-center text-red-500">
        Vous n'avez pas l'autorisation d'accéder à cette page.
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto h-full overflow-y-auto">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-black dark: flex items-center gap-2">
            <UsersIcon className="w-6 h-6 text-primary" />
            Gestion des Utilisateurs et Rôles
          </h1>
          <p className="text-gray-500 dark:text-zinc-400 mt-1">Créez et gérez les comptes et leurs permissions</p>
        </div>
      </div>
      
      <div className="flex space-x-1 bg-zinc-100 dark:bg-zinc-800/50 p-1 rounded-xl mb-8 w-max">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
            activeTab === 'users'
              ? 'bg-white dark:bg-zinc-900 shadow text-primary'
              : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          Utilisateurs
        </button>
        <button
          onClick={() => setActiveTab('roles')}
          className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
            activeTab === 'roles'
              ? 'bg-white dark:bg-zinc-900 shadow text-primary'
              : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          Rôles & Permissions
        </button>
      </div>

      {activeTab === 'roles' ? (
        <RolesManager />
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setIsCreating(!isCreating)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              {isCreating ? 'Annuler' : 'Nouvel Utilisateur'}
            </button>
          </div>
  

      {isCreating && (
        <div className="mb-8 bg-white dark:bg-zinc-900 p-6 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] mb-4">Créer un nouvel utilisateur</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet</label>
              <input required value={name} onChange={e => setName(e.target.value)} type="text" className="w-full p-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input required value={email} onChange={e => setEmail(e.target.value)} type="email" className="w-full p-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
              <input required value={password} onChange={e => setPassword(e.target.value)} type="password" className="w-full p-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
              <select value={role} onChange={e => setRole(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-white">
      {availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}
    </select>
            </div>
            <div className="md:col-span-2 pt-2 flex justify-end">
              <button disabled={isLoading} type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 font-medium">
                Créer l'utilisateur
              </button>
            </div>
          </form>
        </div>
      )}

      
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200 text-xs uppercase font-semibold">
              <tr>
                <th className="px-6 py-4">Utilisateur</th>
                <th className="px-6 py-4">Rôle</th>
                <th className="px-6 py-4">Date de création</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {usersList.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{u.name}</div>
                        <div className="text-xs text-gray-500">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <select
      value={u.role}
      onChange={(e) => handleUpdateRole(u.id, e.target.value)}
      disabled={currentUser?.id === u.id}
      className="p-1 border border-gray-300 rounded text-sm bg-white disabled:opacity-50"
    >
      {availableRoles.some(r => r.id === u.role) 
        ? availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
        : [
            <option key={u.role} value={u.role}>
              {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
            </option>,
            ...availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
          ]
      }
    </select>
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-500">
                    {new Date(u.createdAt).toLocaleDateString('fr-DZ', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {currentUser?.id !== u.id && (
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {usersList.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                    Aucun utilisateur trouvé
                  </td>
                </tr>
              )}
            </tbody>
          </table>
              </div>
    </div>
  </>
)
}
{/* Custom Confirmation Modal */}
      {confirmState.isOpen && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-red-500/10 rounded-xl text-red-500 shrink-0 border border-red-500/20">
                  <AlertCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">{confirmState.title}</h3>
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
                className="px-4.5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-red-500/15 cursor-pointer transition-all"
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
