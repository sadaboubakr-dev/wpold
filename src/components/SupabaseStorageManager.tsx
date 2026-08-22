import React, { useState, useEffect, useRef } from 'react';
import {
  Folder,
  Upload,
  Trash2,
  Download,
  Copy,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  HardDrive,
  FileText,
  Image as ImageIcon,
  FileArchive,
  Check,
  AlertCircle,
  FileCode,
  Eye,
  Database,
  CloudUpload
} from 'lucide-react';
import {
  listBuckets,
  listStorageFiles,
  uploadFileToSupabase,
  deleteStorageFile,
  getPublicStorageUrl,
  ensureBucketExists,
  StorageFile,
  BucketInfo
} from '../utils/supabaseStorage';

export default function SupabaseStorageManager() {
  const [buckets, setBuckets] = useState<string[]>(['documents', 'factures', 'attachments', 'backups']);
  const [activeBucket, setActiveBucket] = useState<string>('documents');
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [newBucketName, setNewBucketName] = useState<string>('');
  const [showAddBucket, setShowAddBucket] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchBuckets();
  }, []);

  useEffect(() => {
    if (activeBucket) {
      loadFiles(activeBucket);
    }
  }, [activeBucket]);

  const fetchBuckets = async () => {
    const res = await listBuckets();
    if (res.data && res.data.length > 0) {
      const names = Array.from(new Set([...res.data.map((b) => b.name || b.id), 'documents', 'factures', 'attachments', 'backups']));
      setBuckets(names);
    }
  };

  const loadFiles = async (bucket: string) => {
    setLoading(true);
    setStatusMessage(null);
    const { files: loadedFiles, error } = await listStorageFiles(bucket);
    if (error) {
      setStatusMessage({
        text: typeof error === 'string' ? error : 'Erreur lors du chargement des fichiers Supabase Storage.',
        type: 'error'
      });
      setFiles([]);
    } else {
      setFiles(loadedFiles || []);
    }
    setLoading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles || uploadedFiles.length === 0) return;

    setUploading(true);
    setStatusMessage({ text: 'Téléversement vers Supabase Storage en cours...', type: 'info' });

    let successCount = 0;
    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i];
      const filePath = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
      const { error } = await uploadFileToSupabase(activeBucket, filePath, file, {
        contentType: file.type,
        upsert: true
      });

      if (!error) {
        successCount++;
      }
    }

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (successCount > 0) {
      setStatusMessage({
        text: `${successCount} fichier(s) téléversé(s) avec succès dans le bucket "${activeBucket}" !`,
        type: 'success'
      });
      loadFiles(activeBucket);
    } else {
      setStatusMessage({
        text: 'Échec du téléversement vers Supabase Storage.',
        type: 'error'
      });
    }
  };

  const handleDeleteFile = async (file: StorageFile) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer définitivement "${file.name}" de Supabase Storage ?`)) return;

    const { success, error } = await deleteStorageFile(activeBucket, file.path || file.name);
    if (success) {
      setStatusMessage({ text: `Fichier "${file.name}" supprimé de Supabase Storage.`, type: 'success' });
      setFiles(files.filter((f) => f.name !== file.name));
    } else {
      setStatusMessage({ text: `Erreur de suppression : ${error || 'Inconnue'}`, type: 'error' });
    }
  };

  const handleCreateBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newBucketName.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    if (!cleanName) return;

    const success = await ensureBucketExists(cleanName, true);
    if (success) {
      if (!buckets.includes(cleanName)) {
        setBuckets([...buckets, cleanName]);
      }
      setActiveBucket(cleanName);
      setNewBucketName('');
      setShowAddBucket(false);
      setStatusMessage({ text: `Bucket "${cleanName}" créé avec succès !`, type: 'success' });
    } else {
      setStatusMessage({ text: `Échec de la création du bucket "${cleanName}".`, type: 'error' });
    }
  };

  const copyToClipboard = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2500);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || '')) {
      return <ImageIcon className="w-5 h-5 text-primary-500" />;
    }
    if (['pdf', 'doc', 'docx', 'txt'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-blue-500" />;
    }
    if (['zip', 'tar', 'gz', 'json', 'csv', 'xlsx'].includes(ext || '')) {
      return <FileArchive className="w-5 h-5 text-amber-500" />;
    }
    return <FileCode className="w-5 h-5 text-zinc-400" />;
  };

  const filteredFiles = files.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-6 text-zinc-100">
      {/* Top Banner Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary-500/10 border border-primary-500/20 rounded-xl text-primary-400">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C]">
              Supabase Storage
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary-500/20 text-primary-300 font-mono">
                Actif
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              Gestionnaire de fichiers, pièces jointes et sauvegardes stockés sur Supabase Storage.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadFiles(activeBucket)}
            disabled={loading}
            className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl border border-zinc-700 transition flex items-center gap-2 text-xs font-medium"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium text-xs flex items-center gap-2 shadow-lg shadow-primary-950/30 transition disabled:opacity-50"
          >
            <CloudUpload className="w-4 h-4" />
            {uploading ? 'Téléversement...' : 'Téléverser un fichier'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      </div>

      {/* Status Messages */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs font-medium ${
            statusMessage.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : statusMessage.type === 'success'
              ? 'bg-primary-500/10 border-primary-500/30 text-primary-300'
              : 'bg-blue-500/10 border-blue-500/30 text-blue-300'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Bucket Selection Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider flex items-center gap-2">
            <Folder className="w-3.5 h-3.5" /> Buckets de stockage
          </label>

          <button
            onClick={() => setShowAddBucket(!showAddBucket)}
            className="text-xs text-primary-400 hover:text-primary-300 font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Nouveau bucket
          </button>
        </div>

        {showAddBucket && (
          <form onSubmit={handleCreateBucket} className="flex gap-2 bg-zinc-800/80 p-3 rounded-xl border border-zinc-700">
            <input
              type="text"
              placeholder="Nom du bucket (ex: archives)"
              value={newBucketName}
              onChange={(e) => setNewBucketName(e.target.value)}
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-primary-500"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs font-medium"
            >
              Créer
            </button>
            <button
              type="button"
              onClick={() => setShowAddBucket(false)}
              className="px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 rounded-lg text-xs"
            >
              Annuler
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          {buckets.map((b) => (
            <button
              key={b}
              onClick={() => setActiveBucket(b)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition flex items-center gap-2 ${
                activeBucket === b
                  ? 'bg-primary-500/20 border-primary-500 text-primary-300 shadow-sm'
                  : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              <Folder className={`w-3.5 h-3.5 ${activeBucket === b ? 'text-primary-400' : 'text-zinc-500'}`} />
              <span>{b}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search & Actions Bar */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher dans ce bucket..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-800/60 border border-zinc-700/80 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-primary-500"
          />
        </div>

        <div className="text-xs text-zinc-400 font-mono">
          {filteredFiles.length} fichier(s) trouvé(s)
        </div>
      </div>

      {/* Files List */}
      <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-950/40">
        {loading ? (
          <div className="p-12 text-center text-zinc-500 space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary-500" />
            <p className="text-xs">Chargement des fichiers depuis Supabase Storage...</p>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 space-y-3">
            <HardDrive className="w-10 h-10 mx-auto text-zinc-600 stroke-1" />
            <p className="text-sm font-medium text-zinc-400">Aucun fichier dans le bucket "{activeBucket}"</p>
            <p className="text-xs text-zinc-500">
              Déposez ou téléversez vos documents pour les stocker en sécurité dans Supabase.
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-primary-400 border border-zinc-700 rounded-xl text-xs font-medium transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Téléverser maintenant
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/60 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-zinc-900/80 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Nom du fichier</th>
                  <th className="py-3 px-4">Taille</th>
                  <th className="py-3 px-4">Date de modification</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/40 text-xs">
                {filteredFiles.map((file) => {
                  const fileUrl = file.publicUrl || getPublicStorageUrl(activeBucket, file.path || file.name);
                  return (
                    <tr key={file.name} className="hover:bg-zinc-900/50 transition group">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {getFileIcon(file.name)}
                          <div>
                            <div className="font-medium text-zinc-200 group-hover:text-primary-400 transition truncate max-w-xs">
                              {file.name}
                            </div>
                            <div className="text-[10px] text-zinc-500 font-mono truncate max-w-xs">
                              {file.path || file.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-400 text-[11px]">
                        {formatFileSize(file.size)}
                      </td>
                      <td className="py-3 px-4 text-zinc-400 text-[11px]">
                        {file.updated_at || file.created_at
                          ? new Date(file.updated_at || file.created_at || '').toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Preview/Open */}
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Ouvrir / Visualiser"
                            className="p-1.5 hover:bg-zinc-800 text-zinc-400 hover:text-primary-400 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </a>

                          {/* Copy Link */}
                          <button
                            onClick={() => copyToClipboard(fileUrl)}
                            title="Copier le lien public"
                            className="p-1.5 hover:bg-zinc-800 text-zinc-400 hover:text-blue-400 rounded-lg transition"
                          >
                            {copiedUrl === fileUrl ? (
                              <Check className="w-4 h-4 text-primary-400" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteFile(file)}
                            title="Supprimer"
                            className="p-1.5 hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
