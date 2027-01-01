async function startup({ id, rootURI }) {
  await Zotero.initializationPromise;
  Services.scriptloader.loadSubScript(
    rootURI + "content/scripts/magpie.js",
    globalThis,
  );
  await globalThis.magpieHooks.startup(id, rootURI);
}
function shutdown() {
  globalThis.magpieHooks?.shutdown();
  delete globalThis.magpieHooks;
}
function install() {}
function uninstall() {}
