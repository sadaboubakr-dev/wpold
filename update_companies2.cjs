const fs = require('fs');
let code = fs.readFileSync('src/components/Companies.tsx', 'utf8');

// Add Users icon
code = code.replace(/import \{ Building2, Plus, Trash2, /g, "import { Users, Building2, Plus, Trash2, ");

// Insert "Gérer les utilisateurs" button in the footer
const footerReplacement = `
                  {/* Footer card controls */}
                  <div className="px-6 py-3.5 bg-zinc-950/40 border-t border-zinc-850/40 flex justify-between items-center text-xs">
                    {isGroupActive ? (
                      <span className="font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> En cours d'utilisation
                      </span>
                    ) : (
                      <span className="font-bold text-zinc-500 flex items-center gap-1.5">
                        Sélectionnez un exercice ci-dessus
                      </span>
                    )}

                    {/* Manage Users Button */}
                    <div className="flex items-center">
                      {(() => {
                        const sampleCompany = companiesList.find(c => c.nom.trim().toLowerCase() === group.nom.trim().toLowerCase());
                        if (sampleCompany && (currentUserRole === 'SUPER_ADMIN' || currentUserRole === 'ADMIN' || currentUserId === sampleCompany.ownerId)) {
                          return (
                            <button
                              type="button"
                              onClick={() => handleOpenUsersModal(sampleCompany)}
                              className="px-3 py-1.5 text-[11px] font-bold tracking-wider text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                              title="Gérer l'accès des utilisateurs à cette société"
                            >
                              <Users className="w-3.5 h-3.5" /> Utilisateurs
                            </button>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
`;

code = code.replace(/\{\/\* Footer card controls \*\/\}(.|\n)*?<\/div>\n\s*<\/div>/, footerReplacement + '\n                </div>');

fs.writeFileSync('src/components/Companies.tsx', code);
