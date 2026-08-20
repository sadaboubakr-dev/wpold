const fs = require('fs');
let code = fs.readFileSync('src/components/Companies.tsx', 'utf8');

const modalHtml = `
      {/* Manage Users Modal */}
      {isUsersModalOpen && selectedCompanyForUsers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 w-full max-w-md shadow-2xl relative">
            <button 
              type="button"
              onClick={() => setIsUsersModalOpen(false)}
              className="absolute top-5 right-5 text-zinc-500 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black text-white flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-primary" /> Attacher des utilisateurs
            </h3>
            <p className="text-xs text-zinc-400 mb-6 font-medium">
              Gérez les accès à la société <span className="text-primary font-bold">{selectedCompanyForUsers.nom}</span>.
            </p>

            <div className="space-y-3 mb-8 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
              {usersList.filter(u => u.id !== selectedCompanyForUsers.ownerId).map(user => (
                <label key={user.id} className="flex items-center gap-3 p-3 rounded-xl border border-zinc-850 hover:border-zinc-700 bg-zinc-900/50 hover:bg-zinc-900 cursor-pointer transition-colors group">
                  <input
                    type="checkbox"
                    checked={authorizedUserIds.includes(user.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setAuthorizedUserIds([...authorizedUserIds, user.id]);
                      } else {
                        setAuthorizedUserIds(authorizedUserIds.filter(id => id !== user.id));
                      }
                    }}
                    className="rounded border-zinc-700 text-primary bg-zinc-950 focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-zinc-200 group-hover:text-white transition-colors">{user.name}</p>
                    <p className="text-[10px] text-zinc-500">{user.email} &bull; {user.role}</p>
                  </div>
                </label>
              ))}
              {usersList.length <= 1 && (
                <p className="text-xs text-zinc-500 italic text-center py-4">Aucun autre utilisateur disponible.</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-850">
              <button
                type="button"
                onClick={() => setIsUsersModalOpen(false)}
                className="px-4 py-2 border border-zinc-800 hover:bg-zinc-900 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveUsers}
                className="px-5 py-2 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                Enregistrer les accès
              </button>
            </div>
          </div>
        </div>
      )}
`;

code = code.replace(/\{isNewExerciceModalOpen && selectedCompanyForNewExercice && \(/, modalHtml + '\n      {isNewExerciceModalOpen && selectedCompanyForNewExercice && (');

fs.writeFileSync('src/components/Companies.tsx', code);
