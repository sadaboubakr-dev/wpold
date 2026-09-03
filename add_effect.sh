sed -i -e '/useEffect(() => {/i\
  useEffect(() => {\
    const handleUpgradeRequired = (e: any) => {\
      setUpgradeAlert({ show: true, message: e.detail });\
    };\
    window.addEventListener("upgrade-required", handleUpgradeRequired);\
    return () => window.removeEventListener("upgrade-required", handleUpgradeRequired);\
  }, []);\
' src/App.tsx
