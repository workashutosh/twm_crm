import React, { useEffect } from 'react';

const ZadarmaWebPhone = () => {
  useEffect(() => {
    const loadZadarmaScripts = async () => {
      const script1 = document.createElement('script');
      script1.src = 'https://my.zadarma.com/webphoneWebRTCWidget/v8/js/loader-phone-lib.js?v=17';
      script1.async = true;

      const script2 = document.createElement('script');
      script2.src = 'https://my.zadarma.com/webphoneWebRTCWidget/v8/js/loader-phone-fn.js?v=17';
      script2.async = true;

      document.head.appendChild(script1);
      document.head.appendChild(script2);

      // Wait for both scripts to load
      await Promise.all([
        new Promise((resolve) => (script1.onload = resolve)),
        new Promise((resolve) => (script2.onload = resolve)),
      ]);

      // Check if the widget function is available and initialize it
      if (window.zadarmaWidgetFn) {
        window.zadarmaWidgetFn(
          'ce4887ea85664a887b4e', // Replace with your actual Zadarma API key
          '588234',     // Replace with your actual SIP number
          'square',       // Widget style: 'square' or 'rounded'
          'en',           // Language: 'ru', 'en', 'es', 'fr', 'de', 'pl', 'ua'
          true,           // Show widget on load
          { right: '10px', bottom: '5px' } // Position as an object
        );
        console.log('Zadarma widget initialized');
      } else {
        console.error('Zadarma widget function not available');
      }
    };

    loadZadarmaScripts().catch((error) => {
      console.error('Error loading Zadarma scripts:', error);
    });

    // Cleanup: Remove scripts when component unmounts
    return () => {
      const scripts = document.querySelectorAll('script[src*="zadarma"]');
      scripts.forEach((script) => document.head.removeChild(script));
    };
  }, []); 

  return (
    <div style={{ minHeight: '200px' }}>
      <h1>Zadarma Web Phone Integration</h1>
      <p>The Zadarma web phone widget should appear below or at the bottom-right corner.</p>
    </div>
  );
};

export default ZadarmaWebPhone;