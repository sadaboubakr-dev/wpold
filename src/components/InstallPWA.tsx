import React, { useState, useEffect } from 'react';
import { Button } from '@mui/material';
import { Download as DownloadIcon } from 'lucide-react';

export default function InstallPWA() {
  const [supportsPWA, setSupportsPWA] = useState(false);
  const [promptInstall, setPromptInstall] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      console.log("we are being triggered :D");
      setSupportsPWA(true);
      setPromptInstall(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const onClick = (evt: React.MouseEvent<HTMLElement>) => {
    evt.preventDefault();
    if (!promptInstall) {
      return;
    }
    promptInstall.prompt();
  };

  if (!supportsPWA) {
    return null;
  }

  return (
    <Button
      variant="outlined"
      size="small"
      startIcon={<DownloadIcon size={16} />}
      onClick={onClick}
      sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
    >
      Install App
    </Button>
  );
}
