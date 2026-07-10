import sys

content = open('src/components/G50.tsx').read()
content = content.replace(
    '                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (\n                      <div key={p} className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-lg print:bg-white print:text-black print:border-none print:shadow-none print:p-0 print:block">\n                        {renderOfficialPageContent(p)}\n                      </div>\n                    ))}',
    '                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (\n                      <div key={p} id={`g50-page-${p}`} className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-lg print:bg-white print:text-black print:border-none print:shadow-none print:p-0 print:block print:[break-after:page]">\n                        {renderOfficialPageContent(p)}\n                      </div>\n                    ))}'
)
content = content.replace(
    '                ) : (\n                  <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-lg print:bg-white print:text-black print:border-none print:shadow-none print:p-0">\n                    {renderOfficialPageContent(officialPage)}\n                  </div>',
    '                ) : (\n                  <div id={`g50-page-${officialPage}`} className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-lg print:bg-white print:text-black print:border-none print:shadow-none print:p-0">\n                    {renderOfficialPageContent(officialPage)}\n                  </div>'
)
open('src/components/G50.tsx', 'w').write(content)
