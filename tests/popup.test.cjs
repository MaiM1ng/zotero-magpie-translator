const { test } = require("node:test");
const assert = require("node:assert/strict");
const { show, panels } = require("../src/modules/popup.ts");
const { jobs } = require("../src/utils/jobs.ts");
const tick = () => new Promise((resolve) => setImmediate(resolve));

// Minimal reader document for exercising actual popup handlers without Zotero.
function fixture(t, translate = "") {
  const doc = { defaultView: new EventTarget() };
  class Element extends EventTarget {
    ownerDocument = doc;
    style = {};
    children = [];
    textContent = "";
    append(node) {
      if (typeof node === "string") this.textContent += node;
      else {
        node.parent = this;
        this.children.push(node);
      }
    }
    remove() {
      this.parent.children = this.parent.children.filter((n) => n !== this);
    }
    replaceChildren() {
      this.children = [];
      this.textContent = "";
    }
    setAttribute(name, value) {
      this[name] = value;
    }
    find(label, buttonOnly = false) {
      if (this.hidden || this.disabled) return;
      if (
        (!buttonOnly || this.type === "button") &&
        (this.textContent === label || this["aria-label"] === label)
      )
        return this;
      for (const child of this.children) {
        const found = child.find(label, buttonOnly);
        if (found) return found;
      }
    }
  }
  doc.body = new Element();
  doc.createElementNS = () => new Element();
  let saved = { active: "magpie", magpie: { translate, explain: "Expert" } };
  global.Zotero = {
    getMainWindow: () => global,
    Prefs: {
      get: () => JSON.stringify(saved),
      set: (_, v) => {
        saved = JSON.parse(v);
      },
    },
  };
  const posts = [];
  const click = async (label) => {
    const b = doc.body.find(label, true);
    assert.ok(b, "找不到按钮 " + label);
    b.dispatchEvent(new Event("click"));
    await tick();
  };
  t.after(() => {
    panels.get(doc)?.();
    delete global.Zotero;
    assert.equal(jobs.size, 0);
  });
  t.mock.method(global, "fetch", async (url, opts) => {
    if (url.endsWith("/hello")) return Response.json({ name: "magpie" });
    if (url.endsWith("/models"))
      return Response.json({ data: [{ id: "Fast" }, { id: "Slow" }] });
    const body = JSON.parse(opts.body);
    posts.push({ ...body, signal: opts.signal });
    if (body.model === "Slow")
      return new Promise((_, reject) =>
        opts.signal.addEventListener("abort", () => reject(Error("stopped"))),
      );
    return Response.json({ choices: [{ message: { content: "译文" } }] });
  });
  return { doc, click, posts, config: () => saved.magpie };
}

test("首次选择模型不自动提交，翻译和解释各自保存", async (t) => {
  const { doc, click, posts, config } = fixture(t);
  show(doc, "sample", "translate");
  await tick();
  await click("Fast");
  assert.equal(posts.length, 0);
  assert.equal(config().translate, "Fast");
  assert.equal(config().explain, "Expert");
  await click("翻译");
  assert.ok(doc.body.find("译文"));
  await click("切换翻译模型");
  await click("Slow");
  assert.equal(posts.length, 1);
  assert.ok(doc.body.find("译文"));
  await click("重新翻译");
  assert.deepEqual(
    posts.map((p) => p.model),
    ["Fast", "Slow"],
  );
  assert.ok(posts.every((p) => p.messages[1].content === "sample"));
  await click("关闭");
  assert.ok(posts[1].signal.aborted);
});

test("生成时切换模型取消旧请求，原选区可再次使用", async (t) => {
  const { doc, click, posts } = fixture(t, "Slow");
  show(doc, "example", "translate");
  await tick();
  await click("切换翻译模型");
  await click("Fast");
  assert.ok(posts[0].signal.aborted);
  assert.equal(posts.length, 1);
  await click("翻译");
  assert.equal(posts[1].model, "Fast");
  assert.ok(doc.body.find("完成"));
});
