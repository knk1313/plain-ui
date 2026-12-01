// components/structure.test.tsx が使う Node の fs、path、url の、必要な分だけの型。
// @types/node を足さずに、型の検査（pnpm check:types）を通すための宣言である
declare module "node:fs" {
  export function readdirSync(path: string, options: { withFileTypes: true }): { name: string; isDirectory(): boolean }[];
  export function readdirSync(path: string): string[];
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: "utf8"): string;
}

declare module "node:path" {
  export function join(...parts: string[]): string;
}

declare module "node:url" {
  export function fileURLToPath(url: string | URL): string;
}
