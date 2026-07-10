import re
content = open('src/components/G50.tsx').read()

# 1. Fix handleExportPDF and handlePrint to just call window.print() instantly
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

# 2. Fix the layout rendering
# Find the start of Layout representation
layout_start = content.find("{/* Layout representation: Clean vs Official */}")
# Find the end of the container (the closing tag before the end of the main grid)
# The grid ends with: 
#             </div>
#           </div>
#         </div>
#       </div>
#     </>
layout_end = content.rfind("            </div>\n          </div>\n        </div>\n      </div>\n    </>")

if layout_start != -1 and layout_end != -1:
    old_layout = content[layout_start:layout_end]
    
    # We will extract the inner content of the clean layout to reuse it
    clean_start_marker = '<div id="g50-clean-container"'
    clean_end_marker = '                </div>\n              </div>\n            )}'
    
    clean_start_idx = old_layout.find(clean_start_marker)
    # The clean layout goes until the end of the old layout
    clean_content_full = old_layout[clean_start_idx:]
    
    # Let's just use regex to replace the outer wrappers
    # Wait, it's safer to just build the new structure and inject the raw clean content
    # Let's find exactly the clean content
    clean_content_inner_start = clean_content_full.find('{/* Header */}')
    # The clean container div closes at the very end.
    
    # To be safe, I'll just write a replacement for the `formLayout === 'official' ? ... : ...`
    pass

