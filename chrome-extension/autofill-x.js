// Runs on https://x.com/compose/articles* to auto-fill Title, 5:2 Top Cover, Rich-Text H2 Body, and Body Images
(function () {
  let hasAutoFilledThisPage = false;

  function dataUrlToFile(dataUrl, filename) {
    const arr = dataUrl.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/png";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function findTitleElement() {
    const candidates = Array.from(
      document.querySelectorAll(
        'textarea, input[type="text"], [contenteditable="true"]'
      )
    );
    return (
      candidates.find((el) => {
        const ph = (
          el.getAttribute("placeholder") ||
          el.getAttribute("aria-label") ||
          el.textContent ||
          ""
        ).toLowerCase();
        return (
          ph.includes("添加标题") ||
          ph.includes("add a title") ||
          ph.includes("title")
        );
      }) || candidates[0]
    );
  }

  function findBodyEditor() {
    const editables = Array.from(
      document.querySelectorAll('[contenteditable="true"], [role="textbox"]')
    );
    const titleEl = findTitleElement();
    const byHint = editables.find((el) => {
      if (el === titleEl) return false;
      const text = (
        el.getAttribute("aria-label") ||
        el.getAttribute("data-placeholder") ||
        el.textContent ||
        ""
      ).toLowerCase();
      return (
        text.includes("开始撰写") ||
        text.includes("start writing") ||
        text.includes("write") ||
        el.className.toString().includes("DraftEditor")
      );
    });
    return byHint || editables.find((el) => el !== titleEl) || null;
  }

  function fillTitle(title) {
    const el = findTitleElement();
    if (!el || !title) return false;
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const proto =
        el.tagName === "TEXTAREA"
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (setter) setter.call(el, title);
      else el.value = title;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    document.execCommand("selectAll", false);
    document.execCommand("insertText", false, title);
    return true;
  }

  function pasteRichBody(html, plain, forceManual) {
    const editor = findBodyEditor();
    if (!editor) return false;

    const fingerprint = (plain || "").trim().slice(0, 28);
    if (
      !forceManual &&
      fingerprint.length >= 10 &&
      (editor.textContent || "").includes(fingerprint)
    ) {
      return true;
    }

    editor.focus();
    const dt = new DataTransfer();
    if (html) dt.setData("text/html", html);
    if (plain) dt.setData("text/plain", plain);
    const pasteEvent = new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData: dt,
    });
    editor.dispatchEvent(pasteEvent);
    return true;
  }

  function uploadTopCoverImage(coverDataUrl) {
    if (!coverDataUrl) return false;
    const inputs = Array.from(
      document.querySelectorAll('input[type="file"][accept*="image"]')
    );
    // Top 5:2 cover input is typically the first file input on the page
    const target = inputs[0];
    if (!target) return false;
    const file = dataUrlToFile(coverDataUrl, "00-cover-5x2.png");
    const dt = new DataTransfer();
    dt.items.add(file);
    target.files = dt.files;
    target.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function insertImageIntoBodyAtCursor(dataUrl, filename) {
    const editor = findBodyEditor();
    const file = dataUrlToFile(dataUrl, filename);

    // 1. Try pasting image File directly at current cursor in X Articles body
    if (editor) {
      editor.focus();
      const dt = new DataTransfer();
      dt.items.add(file);
      const pasteEvent = new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: dt,
      });
      editor.dispatchEvent(pasteEvent);

      // 2. Also try drop event in case Draft.js listens to drop for media files
      const dropEvent = new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
      });
      editor.dispatchEvent(dropEvent);
      return true;
    }

    // 3. Fallback: if a secondary file input (from Insert -> Media) is mounted, populate it
    const inputs = Array.from(
      document.querySelectorAll('input[type="file"][accept*="image"]')
    );
    const mediaInput = inputs.length > 1 ? inputs[inputs.length - 1] : null;
    if (mediaInput) {
      const dt = new DataTransfer();
      dt.items.add(file);
      mediaInput.files = dt.files;
      mediaInput.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    return false;
  }

  function renderFloatingBar(payload, shouldAutoRun) {
    const existing = document.getElementById("x-workflow-autofill-bar");
    if (existing) existing.remove();

    const sectionImages = Array.isArray(payload.sectionImages)
      ? payload.sectionImages
      : [];

    const bar = document.createElement("div");
    bar.id = "x-workflow-autofill-bar";
    bar.style.cssText =
      "position:fixed;bottom:20px;right:20px;z-index:99999;background:#ffffff;border:1px solid #e4e4e7;border-radius:14px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,0.14);font-family:-apple-system,sans-serif;font-size:12px;color:#18181b;display:flex;flex-direction:column;gap:8px;max-width:320px;";

    const imagesHtml =
      sectionImages.length > 0
        ? `
      <div style="border-top:1px solid #f4f4f5;padding-top:8px;display:flex;flex-direction:column;gap:6px;">
        <div style="font-size:11px;color:#52525b;font-weight:600;">正文插图（先在正文点好光标位置再点插入）</div>
        <div style="display:flex;flex-direction:column;gap:4px;max-height:140px;overflow:auto;">
          ${sectionImages
            .map(
              (img, i) => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:#fafafa;border:1px solid #f4f4f5;border-radius:8px;padding:4px 8px;">
              <span style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">图 ${
                i + 1
              } ${img.heading || ""}</span>
              <button data-insert-img="${i}" style="background:#4f46e5;color:#fff;border:none;border-radius:6px;padding:3px 8px;cursor:pointer;font-size:10px;font-weight:600;">插入正文</button>
              <button data-dl-img="${i}" style="background:#fff;color:#52525b;border:1px solid #e4e4e7;border-radius:6px;padding:3px 6px;cursor:pointer;font-size:10px;">下载</button>
            </div>`
            )
            .join("")}
        </div>
      </div>`
        : "";

    bar.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <strong style="font-size:12px;color:#4f46e5;">X-Workflow 自动填稿助手</strong>
        <button id="xwf-close" style="border:none;background:none;cursor:pointer;color:#71717a;font-size:14px;">×</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button id="xwf-all" style="background:#18181b;color:#fff;border:none;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;font-weight:600;">一键填标题+正文+封面</button>
        <button id="xwf-title" style="background:#f4f4f5;color:#18181b;border:1px solid #e4e4e7;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;">填标题</button>
        <button id="xwf-body" style="background:#f4f4f5;color:#18181b;border:1px solid #e4e4e7;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;">贴正文</button>
        ${
          payload.coverDataUrl
            ? `<button id="xwf-cover" style="background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;font-weight:600;">传 5:2 顶部封面</button>`
            : ""
        }
      </div>
      ${imagesHtml}
      <div id="xwf-status" style="font-size:11px;color:#71717a;">已就绪（不会重复粘贴）</div>
    `;

    document.body.appendChild(bar);
    const statusEl = bar.querySelector("#xwf-status");

    const runAll = (forceManual) => {
      const okTitle = fillTitle(payload.title);
      const okBody = pasteRichBody(
        payload.bodyHtml,
        payload.bodyPlain,
        forceManual
      );
      const okCover = payload.coverDataUrl
        ? uploadTopCoverImage(payload.coverDataUrl)
        : false;
      statusEl.textContent = `标题:${okTitle ? "✓" : "待点"} 正文:${
        okBody ? "✓" : "待点"
      }${payload.coverDataUrl ? ` 5:2封面:${okCover ? "✓" : "点上方传5:2"}` : ""}`;
    };

    bar.querySelector("#xwf-close").onclick = () => bar.remove();
    bar.querySelector("#xwf-all").onclick = () => runAll(true);
    bar.querySelector("#xwf-title").onclick = () => {
      statusEl.textContent = fillTitle(payload.title)
        ? "已填入主标题 ✓"
        : "请先点一下「添加标题」再试";
    };
    bar.querySelector("#xwf-body").onclick = () => {
      statusEl.textContent = pasteRichBody(
        payload.bodyHtml,
        payload.bodyPlain,
        true
      )
        ? "已粘贴带 H2 小标题的正文 ✓"
        : "请先点一下「开始撰写」再试";
    };

    const coverBtn = bar.querySelector("#xwf-cover");
    if (coverBtn) {
      coverBtn.onclick = () => {
        const ok = uploadTopCoverImage(payload.coverDataUrl);
        if (ok) {
          statusEl.textContent = "已把 5:2 封面传到最上面 ✓";
        } else {
          downloadDataUrl(payload.coverDataUrl, "00-cover-5x2.png");
          statusEl.textContent = "已为你下载 00-cover-5x2.png，点顶部灰框上传即可";
        }
      };
    }

    bar.querySelectorAll("[data-insert-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-insert-img"));
        const img = sectionImages[idx];
        if (!img?.dataUrl) return;
        const ok = insertImageIntoBodyAtCursor(
          img.dataUrl,
          `0${idx + 1}-section-image.png`
        );
        statusEl.textContent = ok
          ? `已向正文光标处插入图 ${idx + 1}（若 X 拦截则点右侧「下载」后点顶部「插入→媒体」）`
          : `请先在正文里点一下光标位置，再点「插入正文」`;
      });
    });

    bar.querySelectorAll("[data-dl-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-dl-img"));
        const img = sectionImages[idx];
        if (!img?.dataUrl) return;
        downloadDataUrl(img.dataUrl, `0${idx + 1}-section-image.png`);
        statusEl.textContent = `已下载图 ${idx + 1} 到本地`;
      });
    });

    if (shouldAutoRun) {
      setTimeout(() => {
        runAll(false);
        chrome.storage.local.set({
          xWorkflowPendingArticle: {
            ...payload,
            autoFilled: true,
          },
        });
      }, 1200);
    }
  }

  function checkAndRun() {
    if (!location.pathname.includes("/compose/articles")) return;
    chrome.storage.local.get("xWorkflowPendingArticle", (res) => {
      const payload = res.xWorkflowPendingArticle;
      if (!payload) return;
      if (Date.now() - (payload.pushedAt || 0) > 10 * 60 * 1000) return;

      const shouldAutoRun = !payload.autoFilled && !hasAutoFilledThisPage;
      if (shouldAutoRun) {
        hasAutoFilledThisPage = true;
      }
      if (!document.getElementById("x-workflow-autofill-bar")) {
        renderFloatingBar(payload, shouldAutoRun);
      }
    });
  }

  let lastPath = "";
  setInterval(() => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      if (location.pathname.includes("/compose/articles")) {
        setTimeout(checkAndRun, 800);
      }
    }
  }, 800);
})();
