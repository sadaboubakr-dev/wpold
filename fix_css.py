import re
content = open('src/index.css').read()
content = content.replace('padding: 6px 12px !important;', 'padding: 2px 4px !important; font-size: 8px !important; line-height: 1.1 !important;')
content = content.replace('border: 1px solid #a1a1aa !important;', 'border: 1px solid #164e8c !important;')
open('src/index.css', 'w').write(content)
