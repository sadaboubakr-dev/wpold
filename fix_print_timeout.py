content = open('src/components/G50.tsx').read()
content = content.replace('''    setTimeout(() => {
      window.print();
      
      setFormLayout(previousLayout);
      setOfficialPage(previousPage);
    }, 500);''',
'''    setTimeout(() => {
      window.print();
      
      setTimeout(() => {
        setFormLayout(previousLayout);
        setOfficialPage(previousPage);
      }, 500);
    }, 500);''')
open('src/components/G50.tsx', 'w').write(content)
