// Runs on http://localhost:3000 to bridge X-Workflow payloads into chrome.storage.local
(function () {
  window.postMessage({ type: "X_WORKFLOW_EXTENSION_READY" }, "*");

  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data) return;

    if (event.data.type === "X_WORKFLOW_PING") {
      window.postMessage({ type: "X_WORKFLOW_EXTENSION_READY" }, "*");
      return;
    }

    if (event.data.type === "X_WORKFLOW_PUSH_TO_X" && event.data.payload) {
      chrome.storage.local.set(
        {
          xWorkflowPendingArticle: {
            ...event.data.payload,
            pushedAt: Date.now(),
          },
        },
        () => {
          window.postMessage({ type: "X_WORKFLOW_PUSH_SAVED" }, "*");
        }
      );
    }
  });
})();
