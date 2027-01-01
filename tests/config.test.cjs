const test = require("node:test");
const assert = require("node:assert/strict");
const { state, profile } = require("../src/services/config.ts");

test("首次打开设置和缺损配置都可读取默认值", (t) => {
  t.after(() => delete global.Zotero);
  for (const value of [undefined, null, "", "undefined", "{", "null", "{}"]) {
    global.Zotero = { Prefs: { get: () => value } };
    const config = profile(state());
    assert.equal(config.port, "3425");
    assert.equal(config.provider, "magpie");
    assert.equal(config.translate, "");
  }
});
test("加载自定义服务时保留两个已选模型", (t) => {
  t.after(() => delete global.Zotero);
  const saved = { active: "custom", custom: { translate: "A", explain: "B" } };
  global.Zotero = { Prefs: { get: () => JSON.stringify(saved) } };
  assert.equal(profile(state()).translate, "A");
  assert.equal(profile(state()).explain, "B");
});
