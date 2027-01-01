export type Task = "translate" | "explain";
export type Provider = "magpie" | "custom";
export interface Config {
  provider: Provider;
  port: string;
  url: string;
  translate: string;
  explain: string;
  translatePrompt: string;
  explainPrompt: string;
}
export type Saved = { active: Provider } & Partial<Record<Provider, Config>>;
export type Emit = (chunk: string) => void;
