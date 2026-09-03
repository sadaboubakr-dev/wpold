with open("src/components/G50.tsx", "r") as f:
    content = f.read()

old_cleanup = """    // Cleanup
    document.documentElement.classList.remove("pdf-export-mode");
    if (wasHidden) {
      container.classList.remove('block');
      container.classList.add('hidden');
    }
    
    setIsExporting(false);
  };"""

new_cleanup = """    // Cleanup
    document.documentElement.classList.remove("pdf-export-mode");
    if (wasHidden) {
      container.classList.remove('block');
      container.classList.add('hidden');
    }
    
    setIsExporting(false);
    console.warn = originalWarn;
    console.error = originalError;
  } catch (e) {
    setIsExporting(false);
    console.warn = originalWarn;
    console.error = originalError;
    console.error("Erreur globale lors de l'export PDF:", e);
  }
  };"""

content = content.replace(old_cleanup, new_cleanup)

with open("src/components/G50.tsx", "w") as f:
    f.write(content)
