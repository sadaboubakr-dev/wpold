sed -i '/setIsExporting(true);/a\    document.documentElement.classList.add("light");' src/components/G50.tsx
sed -i '/setIsExporting(false);/i\          document.documentElement.classList.remove("light");' src/components/G50.tsx
sed -i '/setFormLayout(previousLayout);/i\        document.documentElement.classList.remove("light");' src/components/G50.tsx
