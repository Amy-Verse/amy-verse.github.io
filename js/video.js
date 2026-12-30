// Covers every <div class="video"> in a note. Nothing is asked of the other site until a reader clicks the button.
// The site, the title and the maker come from the line inside the box: [Title](link) by Maker, on YouTube.
// The choice isn't stored: after a reload it is covered again. Without this script, or for a link not known here,
// the plain link still works. The method: "Website basics - legal and privacy" in the vault.
(() => {
  const make = (tag, attrs, ...inside) => {
    const element = Object.assign(document.createElement(tag), attrs);
    element.append(...inside);
    return element;
  };
  const load = (src) => new Promise((done, failed) => document.head.append(make("script", { src, onload: done, onerror: failed })));

  // link: finds the video or post in its web address. shape: upright, wide or post. frame: address of the player,
  // or fill: puts the post into the box with the site's own script, for sites that need it.
  const META = "https://www.facebook.com/privacy/policy/";
  const SITES = [
    { name: "YouTube", privacy: "https://policies.google.com/privacy",
      link: /^https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:shorts\/|embed\/|live\/|watch\?(?:.*&)?v=)|youtu\.be\/)([\w-]{11})(?![\w-])/,
      shape: (url) => url.includes("/shorts/") ? "upright" : "wide", frame: (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` },
    { name: "Vimeo", privacy: "https://vimeo.com/legal/privacy", link: /^https:\/\/(?:www\.)?vimeo\.com\/(\d+)\/?(?:[?#]|$)/,
      shape: () => "wide", frame: (id) => `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1` },
    { name: "Instagram", privacy: "https://privacycenter.instagram.com/policy", link: /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?((?:p|reel)\/[\w-]+)/,
      shape: () => "post", frame: (id) => `https://www.instagram.com/${id}/embed/` },
    { name: "Facebook", privacy: META, link: /^(https:\/\/(?:www\.|m\.)?facebook\.com\/(?:[^/]+\/(?:posts|videos)\/.+|reel\/\d+.*|watch\/?\?(?:.*&)?v=\d+.*|(?:permalink|photo)(?:\.php|\/)?\?.+))$/,
      shape: () => "post", fill: async (url, box) => {
        const video = /\/videos\/|\/reel\/|\/watch/.test(url);
        const post = make("div", { className: video ? "fb-video" : "fb-post" });
        post.dataset.href = url;
        post.dataset.width = Math.min(500, Math.max(350, box.clientWidth));
        box.append(post);
        if (window.FB) FB.XFBML.parse(box);
        else await load("https://connect.facebook.net/en_GB/sdk.js#xfbml=1&version=v27.0");
      } },
    // TikTok stays a plain link: its player answered TOO_MANY_REQUESTS and played nothing, with two videos on 29 Dec 2026.
    // X (Twitter) stays a plain link: on 29 Dec 2026 its own script left the box empty, 3 of 3 tries with two posts
  ];
  const VIDEO = /youtu|vimeo\.com|\/reel\/|\/videos\/|\/watch/;

  for (const box of document.querySelectorAll("div.video")) {
    const link = box.querySelector("a[href]");
    const site = SITES.find((one) => one.link.test(link?.href));
    if (!site) continue;   // not a site we know: the line stays a plain link

    const id = link.href.match(site.link)[1], shape = site.shape(link.href);
    box.classList.add(shape);
    const title = link.textContent.trim();
    const maker = (link.nextSibling?.textContent ?? "")
      .match(/^\s*(by .+?),? on (?:YouTube|Vimeo|Instagram|Facebook)\b/)?.[1] ?? "";
    const name = `${title} ${maker}`.trim();

    const button = make("button", { type: "button" }, VIDEO.test(link.href) ? "Play the video" : "Show the post");
    if (VIDEO.test(link.href)) button.className = "play";
    const cover = make("div", { className: "video-cover" },
      make("p", { className: "video-title" }, title),
      make("p", { className: "video-maker" }, maker),
      button,
      make("p", { className: "video-privacy" }, `It loads from ${site.name}, which then sees your IP address and may store or read data on your device (`,
        make("a", { href: site.privacy }, "privacy policy"), ")."));
    cover.setAttribute("role", "group");
    cover.setAttribute("aria-label", `${button.textContent}: ${name}`);

    button.addEventListener("click", async () => {
      if (site.frame) {
        const player = make("iframe", {
          className: "video-player", title: name,
          allow: "autoplay; encrypted-media; fullscreen; picture-in-picture", allowFullscreen: true,
          referrerPolicy: "strict-origin-when-cross-origin",   // YouTube refuses to play without the site's name
          src: site.frame(id),
        });
        cover.replaceWith(player);
        player.focus({ preventScroll: true });
        // Instagram tells the page how tall the post is
        if (site.name === "Instagram") addEventListener("message", ({ origin, source, data }) => {
          if (origin !== "https://www.instagram.com" || source !== player.contentWindow) return;
          try { const { type, details } = JSON.parse(data); if (type === "MEASURE" && details.height > 0) player.style.height = `${details.height}px`; } catch { /* another kind of message */ }
        });
        return;
      }
      const post = make("div", { className: "video-post", tabIndex: -1 });
      cover.replaceWith(post);
      post.focus({ preventScroll: true });
      try { await site.fill(id, post); } catch { post.replaceWith(cover); }   // blocked or offline: covered again
    });
    box.prepend(cover);
  }
})();
