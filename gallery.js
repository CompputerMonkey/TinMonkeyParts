/* Product photos, shared by every listing page.
   Put one or more <img> tags inside <div class="photo-gallery">:
   - one photo shows on its own
   - two or more get clickable thumbnails
   - missing photos are skipped, and if none exist a "Photo coming soon" box shows */
(function () {
  function photoLoaded(img) {
    if (img.complete) return Promise.resolve(img.naturalWidth > 0);
    return new Promise(function (resolve) {
      img.addEventListener("load", function () { resolve(true); });
      img.addEventListener("error", function () { resolve(false); });
    });
  }

  function buildGallery(gallery, photos) {
    const main = photos[0];
    main.classList.add("gallery-main");

    const thumbs = document.createElement("div");
    thumbs.className = "gallery-thumbs";

    photos
      .map(function (photo) { return { src: photo.src, alt: photo.alt }; })
      .forEach(function (photo, index) {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", "Show photo " + (index + 1) + ": " + photo.alt);
        button.setAttribute("aria-pressed", String(index === 0));

        const thumb = document.createElement("img");
        thumb.src = photo.src;
        thumb.alt = "";
        button.append(thumb);

        button.addEventListener("click", function () {
          main.src = photo.src;
          main.alt = photo.alt;
          thumbs.querySelectorAll("button").forEach(function (other) {
            other.setAttribute("aria-pressed", String(other === button));
          });
        });
        thumbs.append(button);
      });

    gallery.replaceChildren(main, thumbs);
  }

  document.querySelectorAll(".photo-gallery").forEach(async function (gallery) {
    const all = Array.from(gallery.querySelectorAll("img"));
    const loaded = await Promise.all(all.map(photoLoaded));
    const photos = all.filter(function (_, index) { return loaded[index]; });

    if (photos.length === 0) {
      const placeholder = document.createElement("div");
      placeholder.className = "photo-placeholder";
      placeholder.textContent = "Photo coming soon";
      gallery.replaceChildren(placeholder);
    } else if (photos.length === 1) {
      gallery.replaceChildren(photos[0]);
    } else {
      buildGallery(gallery, photos);
    }
    gallery.classList.add("ready");
  });
})();
