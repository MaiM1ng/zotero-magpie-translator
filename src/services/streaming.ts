import type { Emit } from "../types.ts";
export async function readAnswer(response: Response, emit: Emit) {
  if (response.headers.get("content-type")?.includes("application/json")) {
    const answer = (
      (await response.json()) as {
        choices?: { message?: { content?: unknown } }[];
      }
    ).choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim())
      throw Error("没有收到文本结果");
    emit(answer);
    return;
  }
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "",
    received = false,
    finished = false;
  function line(value: string) {
    if (!value.startsWith("data:")) return;
    const data = value.slice(5).trim();
    if (!data) return;
    if (data === "[DONE]") {
      finished = true;
      return;
    }
    const event = JSON.parse(data);
    if (event.error) throw Error("模型服务返回错误");
    const choice = event.choices?.[0];
    const part = choice?.delta?.content;
    if (typeof part === "string" && part) {
      emit(part);
      received = true;
    }
    if (choice?.finish_reason === "length")
      throw Error("输出已达到模型长度限制");
    if (choice?.finish_reason) finished = true;
  }
  try {
    while (!finished) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split("\n");
      buffer = done ? "" : lines.pop()!;
      for (const item of lines) line(item);
      if (done) break;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (!received) throw Error("没有收到文本结果，请检查模型和接口");
  if (!finished) throw Error("连接提前中断，结果可能不完整");
}
