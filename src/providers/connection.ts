import type { Config } from "../types.ts";
export function base(config: Config) {
  if (config.provider === "magpie") {
    if (
      !/^\d{1,5}$/.test(config.port) ||
      +config.port < 1 ||
      +config.port > 65535
    )
      throw Error("请输入有效端口（1–65535）");
    return "http://127.0.0.1:" + config.port + "/v1";
  }
  let url;
  try {
    url = new URL(config.url);
  } catch {
    throw Error("请填写完整的 API Base URL");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    throw Error("远程服务必须使用 HTTPS");
  if (url.username || url.password || url.search || url.hash)
    throw Error("地址中不能包含账号、密码、查询参数或片段");
  return url.href.replace(/\/+$/, "");
}

async function request(
  url: string,
  key: string,
  signal: AbortSignal,
  body?: object,
) {
  const headers: Record<string, string> = {};
  if (key) headers.Authorization = "Bearer " + key;
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers,
      signal,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Error("连接失败，请检查服务地址和网络，确认服务已启动");
  }
  if (!res.ok) {
    const hint: Record<number, string> = {
      401: "请检查 API Key",
      403: "无权访问",
      404: "请检查地址或模型",
      429: "调用过于频繁或额度不足",
    };
    throw Error(
      "HTTP " + res.status + " · " + (hint[res.status] || "服务请求失败"),
    );
  }
  return res;
}

export async function connect(
  config: Config,
  key: string,
  signal: AbortSignal,
) {
  const root = base(config);
  if (config.provider === "magpie") {
    const hello = await request(root.slice(0, -3) + "/api/hello", "", signal);
    if (((await hello.json()) as { name?: string }).name !== "magpie")
      throw Error("该端口未检测到 Magpie");
    key = ["magpie", "zotero"].join("-");
  }
  return (path: string, body?: object) =>
    request(root + path, key, signal, body);
}
