/* ==========================================================================
   DÉMARRAGE : après tous les modules (la fenêtre d'installation, 09r-pwa.js, doit exister). Sur écran tactile dans un navigateur, le jeu
   ne démarre pas tant que l'installation n'est pas faite ou écartée (voir README, « Version mobile ») ; ailleurs, il démarre aussitôt.
   ========================================================================== */
/* Phones and tablets: desktop only (owner, 6 Dec 2026). Show the "Not available on mobile" screen (shell.html #mobileOnly) and never start the game */
if (COARSE) document.documentElement.classList.add('efc-mobile');
else if (!window.WebGLRenderingContext) $('loadMsg').textContent = _t('WebGL est indisponible sur ce navigateur.');
else if (!pwaGate(boot)) boot();
