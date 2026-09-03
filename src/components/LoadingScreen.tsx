import React from 'react';

export const LoadingScreen = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white transition-colors duration-300">
      <div className="animate-pulse mb-6 flex flex-col items-center">
        <img 
          src="/logo.svg" 
          alt="Logo" 
          className="w-24 h-24 object-contain drop-shadow-lg" 
          onError={(e) => { e.currentTarget.src = '/pwa-logo.svg'; }}
        />
      </div>
      <div className="w-48 h-1.5 bg-zinc-100 rounded-full overflow-hidden relative">
        <div className="absolute top-0 left-0 h-full bg-primary rounded-full w-1/2 animate-loading-bar" />
      </div>
    </div>
  );
};
