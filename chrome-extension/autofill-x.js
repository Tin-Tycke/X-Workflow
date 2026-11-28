// Runs on https://x.com/compose/articles* to auto-fill Title, 5:2 Top Cover, and Rich-Text H2 Body (reliably once)
(function () {
  let hasAutoFilledThisSession = false;

  function dataUrlToBlob(dataUrl) {
    const arr = dataUrl.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/png";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  function dataUrlToFile(dataUrl, filename) {
    const blob = dataUrlToBlob(dataUrl);
    return new File([blob], filename, { type: blob.type });
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function convertBlobToPng(blob) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth || 800;
        c.height = img.naturalHeight || 450;
        const ctx = c.getContext("2d");
        if (ctx) ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        c.toBlob((out) => resolve(out || blob), "image/png");
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(blob);
      };
      img.src = url;
    });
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
    const target = inputs[0];
    if (!target) return false;
    const file = dataUrlToFile(coverDataUrl, "00-cover-5x2.png");
    const dt = new DataTransfer();
    dt.items.add(file);
    target.files = dt.files;
    target.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  // Strictly copies image to OS clipboard without touching X's top cover file input
  async function copyImageToClipboardOnly(dataUrl, filename) {
    try {
      const blob = dataUrlToBlob(dataUrl);
      const pngBlob =
        blob.type === "image/png" ? blob : await convertBlobToPng(blob);
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": pngBlob }),
      ]);
      return { method: "clipboard", ok: true };
    } catch {
      downloadDataUrl(dataUrl, filename);
      return { method: "download", ok: true };
    }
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
      "position:fixed;bottom:20px;right:20px;z-index:99999;background:#ffffff;border:1px solid #e4e4e7;border-radius:14px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,0.14);font-family:-apple-system,sans-serif;font-size:12px;color:#18181b;display:flex;flex-direction:column;gap:8px;max-width:330px;";

    const imagesHtml =
      sectionImages.length > 0
        ? `
      <div style="border-top:1px solid #f4f4f5;padding-top:8px;display:flex;flex-direction:column;gap:6px;">
        <div style="font-size:11px;color:#52525b;font-weight:600;">正文配图（只复制到剪贴板，不碰顶部 5:2 封面）</div>
        <div style="display:flex;flex-direction:column;gap:4px;max-height:150px;overflow:auto;">
          ${sectionImages
            .map(
              (img, i) => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:#fafafa;border:1px solid #f4f4f5;border-radius:8px;padding:4px 8px;">
              <span style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">图 ${
                i + 1
              } ${img.heading || ""}</span>
              <button data-copy-img="${i}" style="background:#4f46e5;color:#fff;border:none;border-radius:6px;padding:3px 8px;cursor:pointer;font-size:10px;font-weight:600;">复制图片</button>
              <button data-dl-img="${i}" style="background:#fff;color:#52525b;border:1px solid #e4e4e7;border-radius:6px;padding:3px 6px;cursor:pointer;font-size:10px;">下载</button>
            </div>`
            )
            .join("")}
        </div>
      </div>`
        : "";

    bar.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <strong style="font-size:12px;color:#4f46e5;">X-Workflow 填稿助手</strong>
        <button id="xwf-close" style="border:none;background:none;cursor:pointer;color:#71717a;font-size:14px;">×</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button id="xwf-all" style="background:#18181b;color:#fff;border:none;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;font-weight:600;">手动全填</button>
        <button id="xwf-title" style="background:#f4f4f5;color:#18181b;border:1px solid #e4e4e7;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;">填标题</button>
        <button id="xwf-body" style="background:#f4f4f5;color:#18181b;border:1px solid #e4e4e7;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;">贴正文</button>
        ${
          payload.coverDataUrl
            ? `<button id="xwf-cover" style="background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:11px;font-weight:600;">传 5:2 封面</button>`
            : ""
        }
      </div>
      ${imagesHtml}
      <div id="xwf-status" style="font-size:11px;color:#71717a;">准备中...</div>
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
      }${payload.coverDataUrl ? ` 5:2封面:${okCover ? "✓" : "点按钮传"}` : ""}`;
      return okTitle || okBody;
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
          statusEl.textContent = "已上传 5:2 封面 ✓";
        } else {
          downloadDataUrl(payload.coverDataUrl, "00-cover-5x2.png");
          statusEl.textContent = "已下载 00-cover-5x2.png，点顶部灰框上传即可";
        }
      };
    }

    bar.querySelectorAll("[data-copy-img]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-copy-img"));
        const img = sectionImages[idx];
        if (!img?.dataUrl) return;
        const res = await copyImageToClipboardOnly(
          img.dataUrl,
          `0${idx + 1}-section-image.png`
        );
        statusEl.textContent =
          res.method === "clipboard"
            ? `图 ${idx + 1} 已复制到剪贴板！点正文光标处按 Cmd+V（不会碰顶部封面）`
            : `已下载图 ${idx + 1}，请在正文点「插入→媒体」上传`;
      });
    });

    bar.querySelectorAll("[data-dl-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-dl-img"));
        const img = sectionImages[idx];
        if (!img?.dataUrl) return;
        downloadDataUrl(img.dataUrl, `0${idx + 1}-section-image.png`);
        statusEl.textContent = `已下载图 ${idx + 1} 到「下载」文件夹`;
      });
    });

    if (shouldAutoRun) {
      // Wait up to 6 seconds for X's React editor to finish mounting, then fill strictly ONCE
      let attempts = 0;
      const waitTimer = setInterval(() => {
        attempts += 1;
        const ready = Boolean(findBodyEditor());
        if (ready || attempts >= 15) {
          clearInterval(waitTimer);
          const filled = runAll(false);
          if (filled || attempts >= 15) {
            chrome.storage.local.set({
              xWorkflowPendingArticle: {
                ...payload,
                autoFilled: true,
              },
            });
          }
        }
      }, 400);
    } else {
      statusEl.textContent = "已就绪（切换草稿不会重复自动填）";
    }
  }

  function initOnce() {
    if (!location.pathname.includes("/compose/articles")) return;
    chrome.storage.local.get("xWorkflowPendingArticle", (res) => {
      const payload = res.xWorkflowPendingArticle;
      if (!payload) return;
      if (Date.now() - (payload.pushedAt || 0) > 10 * 60 * 1000) return;

      const isFresh = Date.now() - (payload.pushedAt || 0) < 90 * 1000;
      const shouldAutoRun =
        !payload.autoFilled && isFresh && !hasAutoFilledThisSession;

      if (shouldAutoRun) {
        hasAutoFilledThisSession = true;
      }
      if (!document.getElementById("x-workflow-autofill-bar")) {
        renderFloatingBar(payload, shouldAutoRun);
      }
    });
  }

  setTimeout(initOnce, 500);
})();
