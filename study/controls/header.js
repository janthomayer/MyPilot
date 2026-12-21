// The standalone iOS app can keep its translucent status bar across page loads.
(() => {
  const root = document.documentElement;
  const header = document.querySelector('header');
  if (navigator.standalone) {
    function checkStatusBar() {
      // Only reserve a fallback when a portrait phone fills the entire screen
      // and WebKit reports no inset. Never add it to an existing safe area.
      const fullHeight = innerHeight >= screen.height - 1;
      const portraitPhone = innerWidth <= 580 && innerWidth < innerHeight;
      const inset = parseFloat(getComputedStyle(root).getPropertyValue('--device-top'));
      if (fullHeight && portraitPhone && !inset) {
        root.style.setProperty('--safe-top', '64px');
      } else {
        root.style.removeProperty('--safe-top');
      }
    }
    checkStatusBar();
    window.addEventListener('resize', checkStatusBar);
    window.addEventListener('pageshow', checkStatusBar);
  }
  // As in the textbook reader, offset sticky content by the actual navigation height.
  if (typeof ResizeObserver === 'function') {
    const measure = () => root.style.setProperty('--bar-height', header.offsetHeight + 'px');
    new ResizeObserver(measure).observe(header, {box: 'border-box'});
    measure();
  }
})();
