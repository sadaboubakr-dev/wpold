import re

content = open('src/components/G50.tsx').read()

# 1. Simplify handleExportPDF and handlePrint
new_export = """  const handleExportPDF = () => {
    window.print();
  };
  
  const handlePrint = () => {
    window.print();
  };"""

content = re.sub(
    r'  const handleExportPDF = \(\) => \{.*?(?=  const handleRefill = \(\) => \{)',
    new_export + '\n',
    content,
    flags=re.DOTALL
)

# 2. Fix the layout logic
old_logic_pattern = r"\{/\* Layout representation: Clean vs Official \*/\}.*?id=\"g50-clean-container\" className=\"[^\"]+\""
new_logic = """{/* Layout representation: Clean vs Official */}
            {/* Always rendered for print. On screen, only visible if formLayout === 'official' && officialPage === 10 */}
            <div id="g50-print-container" className={`lg:col-span-3 space-y-6 print:w-full print:p-0 print:text-[10px] ${formLayout === 'official' && officialPage === 10 ? 'block' : 'hidden print:block'}`}>
              <div className="space-y-12 pb-12 divide-y-2 divide-zinc-800/20 pt-2 print:space-y-0 print:divide-none">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (
                  <div key={p} id={`g50-page-${p}`} className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-lg print:bg-white print:text-black print:border-none print:shadow-none print:p-0 print:block break-after-page print:break-after-page">
                    {renderOfficialPageContent(p)}
                  </div>
                ))}
              </div>
            </div>

            {/* Screen layout for official page 1-9 (Hidden in print) */}
            {formLayout === 'official' && officialPage !== 10 && (
              <div className="lg:col-span-3 space-y-6 print:hidden">
                 <div id={`g50-page-${officialPage}`} className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-lg">
                    {renderOfficialPageContent(officialPage)}
                 </div>
              </div>
            )}

            {/* Screen layout for Clean view (Hidden in print) */}
            {formLayout === 'clean' && (
              <div id="g50-clean-container" className="lg:col-span-3 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-lg print:hidden">"""

content = re.sub(old_logic_pattern, new_logic, content, flags=re.DOTALL)

# 3. Fix the closing braces. Since we replaced `formLayout === 'official' ? (...) : (`
# We need to replace the `)}` at the very end of the file that used to close the ternary operator.
# The end of the file looks like:
#                 </div>
#               </div>
#             )}
#           </div>
#         </div>
#       </div>
#     </>
#   );
# };
# export default G50;
# We just need to ensure the closing braces are correct. The original code had:
#             ) : (
#               <div id="g50-clean-container" ...>
#                 ...
#               </div>
#             )}
# We replaced the start with `{formLayout === 'clean' && ( <div ...>`
# So the closing `)}` is exactly what we need! 
# We don't need to change the closing braces!

open('src/components/G50.tsx', 'w').write(content)
