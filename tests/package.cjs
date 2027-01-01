const { execFileSync } = require("node:child_process");
const { readdirSync, readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const dir = ".scaffold/build";
const files = readdirSync(dir).filter((f) => f.endsWith(".xpi"));
assert.equal(files.length, 1);
const read = (path) =>
  execFileSync("unzip", ["-p", dir + "/" + files[0], path], {
    encoding: "utf8",
  });
const manifest = JSON.parse(read("manifest.json"));
assert.equal(read("LICENSE"), readFileSync("LICENSE", "utf8"));
const pkg = require("../package.json");
const id = manifest.applications.zotero.id;
assert.equal(id, pkg.config.addonID);
assert.equal(files[0], pkg.name + ".xpi");
assert.equal(manifest.name, pkg.config.addonName);
assert.equal(manifest.version, pkg.version);
// Zotero 11 Extension.sys.mjs rejects missing update_url even for local XPI files.
const target = manifest.applications.zotero;
assert.equal(target.strict_min_version, "11.0");
assert.equal(target.strict_max_version, "11.*");
const releases = "https://github.com/MaiM1ng/zotero-magpie-translator/releases";
assert.equal(target.update_url, releases + "/latest/download/update.json");
const feed = JSON.parse(readFileSync(dir + "/update.json", "utf8"));
const { createHash } = require("node:crypto");
const hash = createHash("sha512")
  .update(readFileSync(dir + "/" + files[0]))
  .digest("hex");
assert.deepEqual(feed.addons[id].updates, [
  {
    version: pkg.version,
    update_link: `${releases}/download/v${pkg.version}/${files[0]}`,
    update_hash: "sha512:" + hash,
    applications: {
      zotero: {
        strict_min_version: target.strict_min_version,
        strict_max_version: target.strict_max_version,
      },
    },
  },
]);
const rootURI = "jar:file:///test.xpi!/";
let handler, pane;
const context = vm.createContext({
  Zotero: {
    Reader: {
      registerEventListener(event, fn) {
        assert.equal(event, "renderTextSelectionPopup");
        handler = fn;
      },
      unregisterEventListener(event, fn) {
        assert.equal(fn, handler);
        handler = null;
      },
    },
    PreferencePanes: {
      async register({ src }) {
        assert.match(read(src.slice(rootURI.length)), /MagpieReader.settings/);
        pane = true;
        return "test";
      },
      unregister() {
        pane = false;
      },
    },
  },
  Services: {
    scriptloader: {
      loadSubScript(url) {
        vm.runInContext(read(url.slice(rootURI.length)), context);
      },
    },
  },
});
(async () => {
  vm.runInContext(read("bootstrap.js"), context);
  await context.startup({ id, rootURI });
  assert.equal(typeof handler, "function");
  assert.equal(typeof context.Zotero.MagpieReader.settings, "function");
  assert.ok(pane);
  context.shutdown();
  assert.ok(!handler && !pane && !context.Zotero.MagpieReader);
  console.log("Verified XPI layout and simulated startup/shutdown");
})();
