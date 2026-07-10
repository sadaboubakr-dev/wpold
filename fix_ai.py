import re
content = open('src/components/G50.tsx').read()
content = content.replace('<div className="md:col-span-2">', '<div className="col-span-2">')
open('src/components/G50.tsx', 'w').write(content)
