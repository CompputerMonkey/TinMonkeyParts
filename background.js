/* Subtle background movement, shared by every page.
   The photo stays fixed behind the page and only drifts within its center third. */
(function () {
  // Most of the photo's hidden height the background may move through (1/3 = center third).
  const CENTER_BOUND = 1 / 3;
  // Most the background may move per pixel scrolled. Keeps short pages calm.
  const MAX_SPEED = 0.15;

  const body = document.body;
  const match = getComputedStyle(body, "::before").backgroundImage.match(/url\("?(.*?)"?\)/);
  if (!match || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const photo = new Image();

  function update() {
    const layer = getComputedStyle(body, "::before");
    const layerWidth = parseFloat(layer.width);
    const layerHeight = parseFloat(layer.height);

    // Height of the photo that is cropped off-screen at the current window size.
    const scale = Math.max(layerWidth / photo.naturalWidth, layerHeight / photo.naturalHeight);
    const hidden = photo.naturalHeight * scale - layerHeight;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    let percent = 50;
    if (hidden > 1 && maxScroll > 0) {
      const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
      const travel = Math.min(hidden * CENTER_BOUND, maxScroll * MAX_SPEED);
      percent = 50 + (progress - 0.5) * (travel / hidden) * 100;
    }
    body.style.setProperty("--bg-y", percent.toFixed(3) + "%");
  }

  photo.addEventListener("load", function () {
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    window.addEventListener("load", update);
    update();
  });
  photo.src = match[1];
})();
