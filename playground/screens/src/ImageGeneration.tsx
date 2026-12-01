import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Card, Field, ImageLoader, Select, Textarea, UsageLimit } from "../../../components/index.js";
import { formatDateTime } from "../../../lib/date.js";
import { formatNumber } from "../../../lib/number.js";
import { imageUsage, initialImages, type GeneratedImage } from "./data.js";

// AI の画像の生成。上に使える量の上限、その下に作りたい画像を書くフォーム、生成した画像の並びを置く。
// 生成中の画像の場所には、生成した後と同じ大きさの ImageLoader を置き、進んだ割合を示す（COMPONENTS-124）。
// 画像の生成は見本のため、外の API は呼ばず、決まった図形の SVG を描く。実在の写真は使わない

// 図形の色は、生成した画像の中身の色で、画面の部品の色ではないので、トークンの色は使わない

// 図形の画像の色の組。画像の中身なので、ライトとダークで変えない
const palettes = [
  ["#dbe7f3", "#ffffff", "#7fa6c9"],
  ["#c9ccd1", "#3f6fa3", "#f4f6f8"],
  ["#e9893a", "#f6cf57", "#c8452f"],
  ["#c75c4b", "#f0a24a", "#fff4e6"],
];

/** 決まった番号から、図形の SVG を data URL で作る。同じ番号なら、いつも同じ画像になる */
export function shapeImage(seed: number): string {
  const [ground, first, second] = palettes[(seed + palettes.length - 1) % palettes.length];
  const x = 30 + ((seed * 37) % 40);
  const y = 30 + ((seed * 53) % 40);
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">`,
    `<rect width="100" height="100" fill="${ground}"/>`,
    seed % 2 === 0
      ? `<rect x="${x - 20}" y="${y - 10}" width="44" height="44" fill="${second}"/><circle cx="${100 - x}" cy="${100 - y}" r="16" fill="${first}"/>`
      : `<circle cx="${x}" cy="${y}" r="22" fill="${first}"/><path d="M0 ${y + 30} L100 ${y + 20} L100 ${y + 26} L0 ${y + 36}Z" fill="${second}"/>`,
    `</svg>`,
  ].join("");
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** 生成中の1枚 */
export interface ImageJob {
  id: string;
  /** 何枚目か（1から） */
  index: number;
  progress: number;
}

// 見本の生成で、割合を進める間隔と量
const STEP_MS = 300;
const STEP = 20;

export interface ImageGenerationProps {
  /** 最初の画像。省くと見本のデータ（data.ts）を使う */
  initialImages?: GeneratedImage[];
  /** 最初から生成中の画像。Storybook の「生成中」のストーリーで、進みを止めた画面にするために渡す（タイマーは動かさない） */
  initialJobs?: { prompt: string; jobs: ImageJob[] };
}

export function ImageGeneration({ initialImages: initial = initialImages, initialJobs }: ImageGenerationProps) {
  const [images, setImages] = useState(initial);
  const [prompt, setPrompt] = useState(initialJobs?.prompt ?? "");
  const [count, setCount] = useState("2");
  const [error, setError] = useState<string>();
  const [jobs, setJobs] = useState<ImageJob[]>(initialJobs?.jobs ?? []);
  const [remaining, setRemaining] = useState(imageUsage.remaining);
  // 生成が終わったことを、一度だけ読ませる。生成中の割合は Progress が伝えるので、ここには入れない
  const [announcement, setAnnouncement] = useState("");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const generating = jobs.length > 0;

  // 送った生成の頼み。すべての画像の割合が100%になったら、画像の並びの先頭に足す
  const request = useRef<{ text: string; n: number; started: number }>(undefined);
  useEffect(() => {
    const done = request.current;
    if (!done || jobs.length === 0 || jobs.some(job => job.progress < 100)) return;
    clearInterval(timer.current);
    request.current = undefined;
    const created = new Date();
    setImages(prev => [
      ...jobs.map((job, i) => ({
        id: job.id,
        prompt: done.text,
        alt: `「${done.text}」から生成した、${i + 1}枚目の抽象的な図形の画像`,
        seed: (done.started + i) % 97,
        createdAt: created,
      })),
      ...prev,
    ]);
    setJobs([]);
    setRemaining(value => value - done.n);
    setAnnouncement(`${done.n}枚の画像を生成しました。`);
  }, [jobs]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // 生成中は、Enter キーでの送信も含めて、2回目を受け付けない（docs/form/submitting.md）
    if (generating) return;
    const text = prompt.trim();
    const n = Number(count);
    if (text === "") {
      setError("作りたい画像を入力してください。");
      document.getElementById("image-prompt")?.focus();
      return;
    }
    if (n > remaining) {
      setError(`今月の残りは${remaining}枚です。枚数を減らしてください。`);
      return;
    }
    setError(undefined);
    setAnnouncement("");
    const started = Date.now();
    request.current = { text, n, started };
    setJobs(Array.from({ length: n }, (_, i) => ({ id: `${started}-${i}`, index: i + 1, progress: 0 })));
    timer.current = setInterval(() => {
      setJobs(list => list.map(job => ({ ...job, progress: Math.min(job.progress + STEP, 100) })));
    }, STEP_MS);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">画像の生成</h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">作りたい画像を文で書くと、AIが画像を生成します。</p>
      </div>
      <div className="grid items-start gap-4 @3xl:grid-cols-[2fr_1fr]">
        <Card>
          <form noValidate onSubmit={submit} className="space-y-4">
            <Field id="image-prompt" label="作りたい画像" error={error} description="色、形、雰囲気を書くと、思った画像に近づきます。">
              <Textarea
                value={prompt}
                onChange={event => {
                  setPrompt(event.target.value);
                  // エラーが出ている間だけ、入力のたびに確かめ直す（docs/form/validation-timing.md）
                  if (error && event.target.value.trim() !== "") setError(undefined);
                }}
              />
            </Field>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <Field id="image-count" label="枚数">
                <Select value={count} onChange={event => setCount(event.target.value)}>
                  <option value="1">1枚</option>
                  <option value="2">2枚</option>
                  <option value="4">4枚</option>
                </Select>
              </Field>
              <Button type="submit" variant="primary" pending={generating} pendingLabel="生成中">
                生成する
              </Button>
            </div>
          </form>
        </Card>
        <Card>
          <UsageLimit
            title="今月の画像の生成"
            remaining={remaining}
            max={imageUsage.max}
            valueText={`残り ${formatNumber(remaining)}枚 / ${formatNumber(imageUsage.max)}枚`}
            resetsAt={imageUsage.resetsAt}
          />
        </Card>
      </div>
      <section aria-labelledby="generated" className="space-y-4">
        <h2 id="generated" className="text-lg font-medium leading-normal">
          生成した画像
        </h2>
        <ul className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
          {jobs.map(job => (
            <li key={job.id}>
              {/* 生成した後の画像と同じ大きさで置き、画像が出たときに並びを崩さない */}
              <ImageLoader
                progress={job.progress}
                label={jobs.length > 1 ? `${job.index}枚目の画像を生成しています` : "画像を生成しています"}
                className="aspect-square w-full"
              />
            </li>
          ))}
          {images.map(image => (
            <li key={image.id}>
              <figure className="space-y-2">
                <img src={shapeImage(image.seed)} alt={image.alt} className="aspect-square w-full rounded-lg border" />
                <figcaption className="space-y-1 text-sm leading-relaxed">
                  <span className="block break-words">{image.prompt}</span>
                  <span className="block text-muted-foreground">{formatDateTime(image.createdAt)}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
