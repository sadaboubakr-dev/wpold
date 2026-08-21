import React, { useState, useEffect } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography, Box } from '@mui/material';
import { Download as DownloadIcon, Share as ShareIcon, PlusSquare as PlusSquareIcon } from 'lucide-react';

export default function InstallPWA() {
  const [supportsPWA, setSupportsPWA] = useState(false);
  const [promptInstall, setPromptInstall] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    // Detect if already installed (standalone)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || ('standalone' in window.navigator && (window.navigator as any).standalone);

    if (isIosDevice && !isStandalone) {
      setIsIOS(true);
      setSupportsPWA(true);
      
      const hasAsked = localStorage.getItem('pwaPromptAsked');
      if (!hasAsked) {
        setTimeout(() => setShowPrompt(true), 1500);
      }
    }

    // Detect Android/Chrome native prompt
    const handler = (e: any) => {
      e.preventDefault();
      setSupportsPWA(true);
      setPromptInstall(e);
      
      const hasAsked = localStorage.getItem('pwaPromptAsked');
      if (!hasAsked) {
        setTimeout(() => setShowPrompt(true), 1500);
      }
    };
    
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const onClick = async (evt: React.MouseEvent<HTMLElement>) => {
    evt.preventDefault();
    if (isIOS) {
      // For iOS, they just have to follow instructions, we can't auto-prompt
      setShowPrompt(true);
      return;
    }
    
    if (!promptInstall) {
      return;
    }
    promptInstall.prompt();
    const { outcome } = await promptInstall.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
      setSupportsPWA(false);
      setShowPrompt(false);
    } else {
      console.log('User dismissed the install prompt');
      setShowPrompt(false);
    }
    localStorage.setItem('pwaPromptAsked', 'true');
  };

  const onDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwaPromptAsked', 'true');
  };

  if (!supportsPWA) {
    return null;
  }

  return (
    <>
      <Button
        variant="outlined"
        size="small"
        startIcon={<DownloadIcon size={16} />}
        onClick={() => setShowPrompt(true)}
        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
      >
        Install App
      </Button>

      <Dialog 
        open={showPrompt} 
        onClose={onDismiss}
        {...({ PaperProps: {
          sx: {
            borderRadius: 3,
            p: 1,
            background: 'linear-gradient(180deg, rgba(20, 20, 24, 0.95) 0%, rgba(14, 14, 17, 0.98) 100%)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#fff',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            maxWidth: '400px'
          }
        } } as any)}
      >
        <DialogTitle sx={{ fontWeight: 'black', pb: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ p: 1, bgcolor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: 2, display: 'flex' }}>
            <DownloadIcon size={24} />
          </Box>
          Installer l'Application
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)', mb: 3 }}>
            Installez notre application pour une expérience plus rapide, un accès hors-ligne et pour la retrouver directement sur votre écran d'accueil.
          </Typography>
          
          {isIOS ? (
            <Box sx={{ bgcolor: 'rgba(255,255,255,0.05)', p: 2.5, borderRadius: 2, border: '1px solid rgba(255,255,255,0.1)' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 2, color: '#fff' }}>Pour installer sur iOS :</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ p: 1, bgcolor: '#fff', color: '#000', borderRadius: 1.5, display: 'flex' }}>
                  <ShareIcon size={18} />
                </Box>
                <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                  1. Appuyez sur le bouton <b>Partager</b> dans la barre Safari
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ p: 1, bgcolor: '#fff', color: '#000', borderRadius: 1.5, display: 'flex' }}>
                  <PlusSquareIcon size={18} />
                </Box>
                <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                  2. Sélectionnez <b>Sur l'écran d'accueil</b>
                </Typography>
              </Box>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
          <Button onClick={onDismiss} sx={{ color: 'rgba(255,255,255,0.5)', textTransform: 'none', fontWeight: 'bold' }}>
            Plus tard
          </Button>
          {!isIOS && (
            <Button onClick={onClick} variant="contained" sx={{ bgcolor: '#10b981', '&:hover': { bgcolor: '#059669' }, color: '#fff', textTransform: 'none', fontWeight: 'bold', borderRadius: 2, px: 3 }}>
              Installer maintenant
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
