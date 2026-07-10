sed -i '/{isExporting ? '\''Export en cours...'\'' : '\''Exporter PDF'\''}/!b;n;a\
          <button\
            onClick={() => window.print()}\
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md hover:bg-zinc-700 cursor-pointer active:scale-95"\
            title="Imprimer directement"\
          >\
            <Printer className="w-4 h-4 text-emerald-400" />\
            Imprimer\
          </button>' src/components/G50.tsx
