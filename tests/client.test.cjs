const test = require("node:test");
const assert = require("node:assert/strict");
const client = require("../src/providers/client.ts");
const local = {
  provider: "magpie",
  port: "3425",
  translate: "group",
  translatePrompt: "翻译",
};
const custom = {
  provider: "custom",
  url: "https://example.org/api/v1/",
  explain: "x",
  explainPrompt: "解释",
};

test("地址限制与路径保留", () => {
  assert.equal(client.base(custom), "https://example.org/api/v1");
  for (const url of [
    "http://example.org",
    "https://name@example.org",
    "https://example.org/?key=1",
  ])
    assert.throws(() => client.base({ ...custom, url }));
  assert.throws(() => client.base({ ...local, port: "65536" }));
});

test("本机先确认身份，保留路由组，隔离自定义密钥", async (t) => {
  const calls = [];
  t.mock.method(global, "fetch", async (url, options) => {
    calls.push([url, options.headers.Authorization]);
    return Response.json(
      url.endsWith("/hello")
        ? { name: "magpie" }
        : { data: [{ id: "group", display_name: "路由" }] },
    );
  });
  assert.deepEqual(await client.models(local, "private"), [
    { id: "group", label: "路由" },
  ]);
  assert.deepEqual(calls, [
    ["http://127.0.0.1:3425/api/hello", undefined],
    [
      "http://127.0.0.1:3425/v1/models",
      "Bearer " + ["magpie", "zotero"].join("-"),
    ],
  ]);
});

test("身份不符时不发送选区", async (t) => {
  const mock = t.mock.method(global, "fetch", async () =>
    Response.json({ name: "other" }),
  );
  await assert.rejects(client.chat(local, "", "translate", "内容"), /未检测/);
  assert.equal(mock.mock.callCount(), 1);
});
test("自定义解释模型与非流式响应", async (t) => {
  let call, result;
  t.mock.method(global, "fetch", async (url, options) => {
    call = { url, ...options };
    return Response.json({ choices: [{ message: { content: "结果" } }] });
  });
  await client.chat(
    custom,
    "private",
    "explain",
    "选区",
    undefined,
    (s) => (result = s),
  );
  assert.equal(call.url, "https://example.org/api/v1/chat/completions");
  assert.equal(call.headers.Authorization, "Bearer private");
  assert.equal(call.redirect, "error");
  assert.equal(JSON.parse(call.body).model, "x");
  assert.equal(result, "结果");
});
test("逐字节拆分中文 SSE 与结束标记", async () => {
  const stream = new ReadableStream({
    start(c) {
      for (const byte of new TextEncoder().encode(
        'data: {"choices":[{"delta":{"content":"学术"}}]}\r\n\r\ndata: [DONE]',
      ))
        c.enqueue(Uint8Array.of(byte));
      c.close();
    },
  });
  let result = "";
  await client.readAnswer(new Response(stream), (s) => (result += s));
  assert.equal(result, "学术");
});
test("中断响应不能误报完成", async () => {
  await assert.rejects(
    client.readAnswer(
      new Response('data: {"choices":[{"delta":{"content":"半"}}]}'),
      () => {},
    ),
    /中断/,
  );
});
