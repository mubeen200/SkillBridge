import { createRoot } from 'react-dom/client';
import { setupIonicReact } from '@ionic/react';

/* Ionic core + structural CSS (no Ionic typography/normalize: Tailwind owns those) */
import '@ionic/react/css/core.css';
import '@ionic/react/css/structure.css';

/* Fraunces is bundled locally (used only for the SkillBridge wordmark) so the
   native app never depends on a font CDN. UI text uses the iOS system font. */
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';

import App from './App.tsx';
import './index.css';

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Force the iOS design language everywhere (push/pop transitions, edge swipe-back,
// sheet/action-sheet styling) — SkillBridge ships as an iOS-first app.
setupIonicReact({
  mode: 'ios',
  swipeBackEnabled: true,
  animated: !prefersReducedMotion,
});

createRoot(document.getElementById('root')!).render(<App />);
