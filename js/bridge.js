// Uses the real Chrome extension APIs when installed as an extension.
// When the page is opened as a plain file (for preview/testing) it falls back to harmless no-ops.
(function () {
  const real = window.chrome && chrome.runtime && chrome.runtime.id;
  window.deskReal = !!real;
  window.desk = real ? chrome : {
    storage: { local: { set() {}, get(k, cb) { if (cb) cb({}); } }, onChanged: { addListener() {} } },
    runtime: { sendMessage() { return Promise.resolve(); }, onMessage: { addListener() {} } },
    notifications: { create() {} }
  };
})();
