import re
content = open('src/components/G50.tsx').read()

content = content.replace('className="grid grid-cols-1 md:grid-cols-12', 'className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12')
content = content.replace('className="md:col-span-3"', 'className="md:col-span-3 print:col-span-3"')
content = content.replace('className="md:col-span-5"', 'className="md:col-span-5 print:col-span-5"')
content = content.replace('className="md:col-span-4', 'className="md:col-span-4 print:col-span-4')

open('src/components/G50.tsx', 'w').write(content)
