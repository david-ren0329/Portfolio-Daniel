(() => {
  const P = window.PROJECTS || [];
  const C = window.CONTACT || {};
  const $ = (s, el = document) => el.querySelector(s);
  const img = (name, thumb) => `assets/img/${thumb ? "thumb/" : ""}${name}.webp`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* ---------- project cards ---------- */
  const grid = $("#grid");
  const more = $("#more");
  let filter = "all";
  let showAll = false;

  const matches = (p) => filter === "all" || p.company === filter || p.tags.includes(filter);

  function render() {
    const list = P.filter(matches);
    const visible = filter === "all" && !showAll ? list.filter((p) => p.featured) : list;
    grid.innerHTML = visible.map((p, i) => `
      <button class="card${i === 0 && (visible.length + 1) % 3 === 0 ? " wide" : ""}" data-open="${p.id}" style="--hue:${p.hue};--i:${i}" aria-label="Open ${esc(p.title)} case file">
        <img src="${img(p.cover, true)}" width="640" height="400" alt="" loading="${i < 3 ? "eager" : "lazy"}" decoding="async">
        <span class="card-top mono"><span class="co-tag">${esc(p.company)}</span><span>${esc(p.period)}</span></span>
        <span class="card-bot">
          <span class="card-tags">${esc(p.tags.join(" · "))}</span>
          <span class="card-title">${esc(p.title)}</span>
          <span class="card-strap">${esc(p.strap)}</span>
          <span class="card-cta">Open case file <i>→</i></span>
        </span>
      </button>`).join("");

    const hidden = list.length - visible.length;
    more.hidden = filter !== "all" || (hidden <= 0 && !showAll);
    more.querySelector("span").textContent = showAll ? "Show fewer" : "Show all projects";
    $("#more-count").textContent = showAll ? "−" : `+${hidden}`;
  }

  document.querySelector(".filters").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    filter = b.dataset.f;
    document.querySelectorAll(".filters button").forEach((x) => x.classList.toggle("on", x === b));
    render();
  });

  more.addEventListener("click", () => {
    showAll = !showAll;
    render();
    if (!showAll) $("#work").scrollIntoView();
  });

  grid.addEventListener("pointermove", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--x", `${e.clientX - r.left}px`);
    card.style.setProperty("--y", `${e.clientY - r.top}px`);
  });

  /* ---------- project modal ---------- */
  const pm = $("#pm");
  const box = pm.querySelector(".pm");
  const stage = $("#pm-stage");
  const thumbs = $("#pm-thumbs");
  let current = -1;
  let shot = 0;
  let opener = null;

  function show(k) {
    const p = P[current];
    shot = (k + p.media.length) % p.media.length;
    const m = p.media[shot];
    stage.classList.toggle("dark", !!m.dark);
    const pic = `<img class="bg" src="${img(m.src)}" alt="" aria-hidden="true"><img class="fg" src="${img(m.src)}" alt="${esc(m.alt)}">`;
    stage.innerHTML = m.yt
      ? `${pic}<button class="yt" data-yt="${m.yt}" aria-label="Play ${esc(m.alt)}"><span class="play" aria-hidden="true"></span></button>`
      : pic;
    thumbs.querySelectorAll("button").forEach((b, i) => b.classList.toggle("on", i === shot));
    const on = thumbs.children[shot];
    if (on) on.scrollIntoView({ block: "nearest", inline: "center" });
  }

  function fill(i) {
    const p = P[i];
    current = i;
    box.style.setProperty("--hue", p.hue);
    $("#pm-meta").textContent = `${p.company} · ${p.period} · ${p.tags.join(" · ")}`;
    $("#pm-title").textContent = p.title;
    $("#pm-head").textContent = p.headline || p.strap;
    $("#pm-stats").innerHTML = (p.stats || []).map(([v, l]) => `<li><b>${esc(v)}</b><span>${esc(l)}</span></li>`).join("");
    $("#pm-sum").textContent = p.summary;
    $("#pm-did").innerHTML = p.did.map((d) => `<li>${esc(d)}</li>`).join("");
    $("#pm-stack").innerHTML = p.stack.map((s) => `<span>${esc(s)}</span>`).join("");
    $("#pm-links").innerHTML = p.links.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} <span aria-hidden="true">↗</span></a>`).join("");
    $("#pm-prev").textContent = P[(i - 1 + P.length) % P.length].title;
    $("#pm-next").textContent = P[(i + 1) % P.length].title;
    $("#pm-dots").innerHTML = P.map((q, k) => `<button data-go="${k}" class="${k === i ? "on" : ""}" aria-label="${esc(q.title)}"></button>`).join("");
    thumbs.innerHTML = p.media.length > 1 ? p.media.map((m) => `
      <button class="${m.yt ? "is-video" : ""}" aria-label="Show ${esc(m.alt)}">
        <img src="${img(m.src)}" alt="" loading="lazy" decoding="async">
      </button>`).join("") : "";
    pm.querySelectorAll(".pm-arrow").forEach((a) => (a.hidden = p.media.length < 2));
    show(0);
    $("#pm-body").scrollTop = 0;
    history.replaceState(null, "", `#work/${p.id}`);
  }

  function open(id, from) {
    const i = P.findIndex((p) => p.id === id);
    if (i < 0) return;
    opener = from || null;
    fill(i);
    if (!pm.open) pm.showModal();
  }

  function go(i) {
    pm.classList.remove("swap");
    void pm.offsetWidth;
    pm.classList.add("swap");
    fill((i + P.length) % P.length);
  }

  document.addEventListener("click", (e) => {
    const o = e.target.closest("[data-open]");
    if (o) return open(o.dataset.open, o);
    const z = e.target.closest("[data-zoom]");
    if (z) return zoom(z);
  });

  pm.addEventListener("click", (e) => {
    if (e.target === pm || e.target.closest("[data-close]")) return pm.close();
    const s = e.target.closest("[data-step]");
    if (s) return go(current + +s.dataset.step);
    const d = e.target.closest("[data-go]");
    if (d) return go(+d.dataset.go);
    const a = e.target.closest("[data-img]");
    if (a) return show(shot + +a.dataset.img);
    const t = e.target.closest(".pm-thumbs button");
    if (t) return show([...thumbs.children].indexOf(t));
    const yt = e.target.closest("[data-yt]");
    if (yt) {
      stage.insertAdjacentHTML("beforeend", `<iframe src="https://www.youtube-nocookie.com/embed/${yt.dataset.yt}?autoplay=1&rel=0" title="Product video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`);
      yt.remove();
    }
  });

  pm.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") go(current + 1);
    if (e.key === "ArrowLeft") go(current - 1);
  });

  let touchX = null;
  pm.querySelector(".pm-media").addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  pm.querySelector(".pm-media").addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) show(shot + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  pm.addEventListener("close", () => {
    stage.innerHTML = "";
    history.replaceState(null, "", location.pathname + location.search);
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  });

  /* ---------- lightbox ---------- */
  const lb = $("#lb");
  function zoom(el) {
    const im = lb.querySelector("img");
    im.src = img(el.dataset.zoom);
    im.alt = el.querySelector("img")?.alt || "";
    lb.querySelector(".cap").textContent = el.dataset.cap || "";
    lb.showModal();
  }
  lb.addEventListener("click", (e) => {
    if (e.target === lb || e.target.closest("[data-close]")) lb.close();
  });

  /* ---------- résumé viewer ---------- */
  const cv = $("#cv");
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-cv]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (!cv.querySelector("iframe")) {
      const f = document.createElement("iframe");
      f.title = "Daniel Roberts résumé";
      f.onload = () => f.classList.add("on");
      f.src = "assets/resume/resume.html";
      cv.querySelector(".cv-view").append(f);
    }
    cv.showModal();
  });
  cv.addEventListener("click", (e) => {
    if (e.target === cv || e.target.closest("[data-close]")) cv.close();
  });

  /* ---------- contact ---------- */
  const bare = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const rows = [
    ["i-mail", "Email", C.email, C.email && `mailto:${C.email}`, C.email, "#7cc8ff", "copy"],
    ["i-phone", "Phone", C.phone, C.phone && `tel:${C.phone.replace(/[^\d+]/g, "")}`, C.phone, "#5cf2b6", "copy"],
    ["i-in", "LinkedIn", C.linkedin, C.linkedin, C.linkedin && bare(C.linkedin), "#8ab8ff", "i-ext"],
    ["i-doc", "Résumé", C.resume, C.resume, "View & download", "#f2c14e", "i-eye"],
    ["i-pin", "Based in", C.location, "", C.location, "#ff7a59", ""],
  ];
  const svg = (id, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const list = $("#contact-list");
  list.innerHTML = rows.map(([ic, label, val, href, text, hue, act]) => {
    const ext = href && /^https?:/.test(href);
    const body = `<span class="ct-ico">${svg(ic)}</span><span class="ct-txt"><span class="mono">${label}</span><strong>${val ? esc(text).replace(/[@/]/g, "$&<wbr>") : "Coming soon"}</strong></span>`;
    const link = href && val;
    const main = link
      ? `<a class="ct-main" href="${esc(href)}" aria-label="${esc(`${label}: ${text}`)}"${ext ? ' target="_blank" rel="noopener"' : ""}${label === "Résumé" ? " data-cv" : ""}>${body}</a>`
      : `<span class="ct-main">${body}</span>`;
    const side = !val || !act ? ""
      : act === "copy"
        ? `<button type="button" class="ct-act" data-act="copy" data-copy="${esc(text)}" aria-label="Copy ${label.toLowerCase()}" title="Copy ${label.toLowerCase()}">${svg("i-copy")}${svg("i-check", "ok")}</button>`
        : `<span class="ct-act" data-act="${act.slice(2)}" aria-hidden="true">${svg(act)}</span>`;
    return `<li><div class="ct-card${link ? " is-link" : ""}${val ? "" : " soon"}" style="--hue:${hue}">${main}${side}</div></li>`;
  }).join("");
  list.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
    b.classList.add("done");
    b.setAttribute("aria-label", "Copied");
    clearTimeout(b._t);
    b._t = setTimeout(() => { b.classList.remove("done"); b.setAttribute("aria-label", b.title); }, 1600);
  });

  const form = $("#ct-form");
  const note = $("#ct-note");
  const count = $("#ct-count");
  const idle = note.textContent;
  const say = (msg, kind = "") => { note.textContent = msg; note.className = `ct-note mono ${kind}`; };
  form.addEventListener("input", (e) => {
    form.classList.add("typing");
    clearTimeout(form._t);
    form._t = setTimeout(() => form.classList.remove("typing"), 900);
    if (e.target.name === "message") count.textContent = `${e.target.value.length} / 2000`;
    if (note.classList.contains("err")) say(idle);
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    form.classList.add("tried");
    if (!form.checkValidity()) {
      say("Please fill in your name, a valid email and a message.", "err");
      form.querySelector(":invalid").focus();
      return;
    }
    const d = Object.fromEntries(new FormData(form));
    if (d._honey) return;
    const subject = `Portfolio: ${d.topic} from ${d.name}`;
    if (C.formEndpoint) {
      form.classList.add("busy");
      say("Sending…");
      try {
        const res = await fetch(C.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name: d.name, email: d.email, topic: d.topic, message: d.message, _subject: subject, _replyto: d.email }),
        });
        if (!res.ok) throw new Error(res.status);
        form.classList.add("sent");
        $("#ct-done").hidden = false;
        form.reset();
        count.textContent = "0 / 2000";
        say(idle);
      } catch {
        say(C.email ? `Couldn't send right now. Email me at ${C.email}.` : "Couldn't send right now. Please try again in a moment.", "err");
      }
      form.classList.remove("busy");
    } else if (C.email) {
      location.href = `mailto:${C.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${d.message}\n\n${d.name} · ${d.email}`)}`;
      say("Opening your mail app…", "ok");
    } else {
      say("The inbox is being connected. Please check back very soon!", "warn");
    }
  });
  $("#ct-again").addEventListener("click", () => {
    form.classList.remove("sent", "tried");
    $("#ct-done").hidden = true;
    form.querySelector("input[name=name]").focus();
  });

  /* ---------- tab switchers ---------- */
  const tabs = (btns, panels, onShow) => {
    const pick = (i) => {
      btns.forEach((b, k) => b.setAttribute("aria-selected", k === i));
      panels.forEach((p, k) => { p.hidden = k !== i; });
      if (onShow) onShow(panels[i]);
    };
    btns.forEach((b, i) => {
      b.addEventListener("click", () => pick(i));
      b.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = (i + d + btns.length) % btns.length;
        pick(n);
        btns[n].focus();
      });
    });
    pick(0);
  };
  tabs([...document.querySelectorAll(".co-switch button")], [...document.querySelectorAll(".co")], (p) => {
    p.querySelectorAll(".reveal").forEach((r) => r.classList.add("in"));
    p.classList.remove("in-swap");
    void p.offsetWidth;
    p.classList.add("in-swap");
  });
  tabs([...document.querySelectorAll(".sk-tabs button")], [...document.querySelectorAll(".sk")], (p) => {
    document.querySelectorAll(".sk.show").forEach((s) => s.classList.remove("show"));
    void p.offsetWidth;
    p.classList.add("show");
  });

  /* ---------- discovery nudges ---------- */
  const nudge = (host, text, pos = "", flash = host) => {
    host.classList.add("nudge-host");
    const ping = document.createElement("mark");
    ping.className = "ping";
    ping.setAttribute("aria-hidden", "true");
    flash.append(ping);
    flash.classList.add("nudging");
    let hint;
    if (text) {
      hint = document.createElement("mark");
      hint.className = `hint ${pos}`;
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = text;
      host.append(hint);
    }
    const end = () => {
      clearTimeout(t);
      flash.classList.remove("nudging");
      ping.remove();
      if (hint) { hint.classList.add("out"); setTimeout(() => hint.remove(), 400); }
    };
    const t = setTimeout(end, 5200);
    host.addEventListener("click", end, { once: true });
  };

  const moreLeft = () => $("#more-count").textContent.replace(/\D/g, "");
  const cues = [
    [".co-switch [data-co='1']", (el) => el.getAttribute("aria-selected") === "false" && nudge(el, "Tap · 5 more years here")],
    [".co-more summary", (el) => !el.parentNode.open && nudge(el, "The full story is inside", "r")],
    [".verbs", (el) => nudge(el.querySelector("button"), "Click to open the case file", "side")],
    ["#more", (el) => !el.hidden && nudge(el, `${moreLeft()} more case files inside`)],
    [".skills", (el) => {
      const t = el.querySelector(".sk-tabs");
      if (!t || !t.offsetWidth) return;
      t.querySelectorAll(".ic").forEach((ic, i) => ic.style.setProperty("--i", i));
      t.classList.add("scan");
      setTimeout(() => t.classList.remove("scan"), 2400);
      nudge(el, "6 skill areas · tap to explore", "l", t);
    }],
  ];

  if ("IntersectionObserver" in window) {
    const queue = [];
    let busy = false;
    const next = () => {
      if (busy || !queue.length) return;
      busy = true;
      const [el, fn] = queue.shift();
      fn(el);
      setTimeout(() => { busy = false; next(); }, 1600);
    };
    const fns = new Map();
    const start = () => {
      const seen = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (!e.isIntersecting || !e.target.offsetParent || e.target.closest("[hidden]")) return;
          seen.unobserve(e.target);
          queue.push([e.target, fns.get(e.target)]);
          setTimeout(next, 450);
        });
      }, { rootMargin: "-18% 0px -22% 0px", threshold: 0.6 });
      cues.forEach(([sel, fn]) => document.querySelectorAll(sel).forEach((el) => { fns.set(el, fn); seen.observe(el); }));
    };
    const evs = ["wheel", "touchmove", "keydown", "scroll"];
    const first = () => { evs.forEach((ev) => removeEventListener(ev, first)); setTimeout(start, 300); };
    evs.forEach((ev) => addEventListener(ev, first, { passive: true }));
  }

  /* ---------- reveal + nav highlight ---------- */
  const blocks = document.querySelectorAll(".sec-head, .co-switch, .summary, .co-stage, .co-big, .verbs, .track, .co-more, .edu, .skills, .contact > :not(.sec-head)");
  blocks.forEach((b) => b.classList.add("reveal"));
  const links = [...document.querySelectorAll(".bar nav a")];
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    blocks.forEach((b) => io.observe(b));

    const spy = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) links.forEach((a) => a.classList.toggle("here", a.hash === `#${e.target.id}`));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main > section[id]").forEach((s) => spy.observe(s));

    const hero = $(".hero");
    new IntersectionObserver(([e]) => hero.classList.toggle("idle", !e.isIntersecting)).observe(hero);
  } else {
    blocks.forEach((b) => b.classList.add("in"));
  }

  $("#yr").textContent = new Date().getFullYear();

  /* ---------- profile view counter (counts each browser once; shown in the footer) ---------- */
  {
    const api = "https://abacus.jasoncameron.dev";
    const key = "danielroberts-portfolio/views";
    const ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
    if (/[?&]me\b/.test(location.search)) ls("vw-me", "1"); // visit ?me once to keep your own views out
    const skip = ls("vw-me") || navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent) || /^(localhost|127\.|file)/.test(location.hostname + location.protocol);
    const run = () => {
      const counted = ls("vw-seen");
      fetch(`${api}/${counted || skip ? "get" : "hit"}/${key}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((j) => {
          if (!counted && !skip) ls("vw-seen", "1");
          $("#views").textContent = Number(j.value).toLocaleString("en-US");
          $("#views").hidden = false;
        })
        .catch(() => {});
    };
    addEventListener("load", () => ("requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 2500 }) : setTimeout(run, 1200)));
  }

  render();
  const deep = location.hash.match(/^#work\/(.+)$/);
  if (deep) open(deep[1]);
})();
