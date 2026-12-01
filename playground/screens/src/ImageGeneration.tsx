import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Card, Field, ImageError, ImageLoader, Select, Textarea, UsageLimit } from "../../../components/index.js";
import { formatDateTime } from "../../../lib/date.js";
import { formatNumber } from "../../../lib/number.js";
import { imageUsage, initialImages, type GeneratedImage } from "./data.js";

// AI の画像の生成。上に使える量の上限、その下に作りたい画像を書くフォーム、生成した画像の並びを置く。
// 生成中の画像の場所には、生成した後と同じ大きさの ImageLoader を置き、進んだ割合を示す（COMPONENTS-124）。
// 生成に失敗した画像の場所には、同じ大きさの ImageError を置き、その1枚だけを生成し直せるようにする（COMPONENTS-128）。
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
  /** 生成に失敗した理由。失敗した画像だけに付ける。見本の生成は失敗しないので、Storybook の「生成に失敗した」のストーリーで渡す */
  error?: string;
}

// 見本の生成で、割合を進める間隔と量
const STEP_MS = 300;
const STEP = 20;

export interface ImageGenerationProps {
  /** 最初の画像。省くと見本のデータ（data.ts）を使う */
  initialImages?: GeneratedImage[];
  /** 最初から生成中の画像。Storybook の「生成中」「生成に失敗した」のストーリーで、進みを止めた画面にするために渡す（タイマーは動かさない） */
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
  // 生成し直したときに、押したボタンが ImageLoader に替わって消えるので、フォーカスを移す先（A11Y-006）
  const headingRef = useRef<HTMLHeadingElement>(null);

  // 失敗した画像は、生成し直すまで並びに残るが、生成中には数えない
  const generating = jobs.some(job => !job.error);

  // 送った生成の頼み。失敗していない画像の割合がすべて100%になったら、画像の並びの先頭に足す。失敗した画像は並びに残す
  const request = useRef<{ text: string; started: number }>(undefined);
  // 最後に送った指示。失敗した画像を生成し直すときに、同じ指示で生成する
  const lastPrompt = useRef(initialJobs?.prompt ?? "");
  useEffect(() => {
    const done = request.current;
    if (!done || jobs.length === 0 || jobs.some(job => !job.error && job.progress < 100)) return;
    clearInterval(timer.current);
    timer.current = undefined;
    request.current = undefined;
    const finished = jobs.filter(job => !job.error);
    if (finished.length === 0) return;
    const created = new Date();
    setImages(prev => [
      ...finished.map(job => ({
        id: job.id,
        prompt: done.text,
        alt: `「${done.text}」から生成した、${job.index}枚目の抽象的な図形の画像`,
        seed: (done.started + job.index - 1) % 97,
        createdAt: created,
      })),
      ...prev,
    ]);
    setJobs(list => list.filter(job => job.error));
    setRemaining(value => value - finished.length);
    setAnnouncement(`${finished.length}枚の画像を生成しました。`);
  }, [jobs]);

  // 割合を進めるタイマーを動かす。動いていれば、そのままにする
  const startTimer = () => {
    if (timer.current) return;
    timer.current = setInterval(() => {
      setJobs(list => list.map(job => (job.error ? job : { ...job, progress: Math.min(job.progress + STEP, 100) })));
    }, STEP_MS);
  };

  // 失敗した1枚を、同じ指示で生成し直す
  const retry = (id: string) => {
    request.current ??= { text: lastPrompt.current, started: Date.now() };
    setAnnouncement("");
    setJobs(list => list.map(job => (job.id === id ? { id: job.id, index: job.index, progress: 0 } : job)));
    startTimer();
    headingRef.current?.focus();
  };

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
    request.current = { text, started };
    lastPrompt.current = text;
    // 新しく頼んだら、前の頼みで失敗した画像は並びから外す
    setJobs(Array.from({ length: n }, (_, i) => ({ id: `${started}-${i}`, index: i + 1, progress: 0 })));
    startTimer();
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
        <h2 id="generated" ref={headingRef} tabIndex={-1} className="text-lg font-medium leading-normal outline-none">
          生成した画像
        </h2>
        <ul className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
          {jobs.map(job => {
            // 2枚以上を頼んだときは、何枚目かで見分ける。失敗した1枚だけが残っても、何枚目かを書く
            const nth = jobs.length > 1 || job.index > 1 ? `${job.index}枚目の` : "";
            return (
              <li key={job.id}>
                {/* 生成した後の画像と同じ大きさで置き、画像が出たときや失敗したときに並びを崩さない。
                    幅が狭く、失敗の文が正方形に収まらないときは、ImageError が文に合わせて縦に伸びる。画像の下の説明の文と同じく、
                    行の高さが中身で変わるだけで、列の幅と並びの順は変わらない */}
                {job.error ? (
                  <ImageError
                    label={`${nth}画像を生成できませんでした`}
                    message={job.error}
                    onRetry={() => retry(job.id)}
                    className="aspect-square w-full"
                  />
                ) : (
                  <ImageLoader progress={job.progress} label={`${nth}画像を生成しています`} className="aspect-square w-full" />
                )}
              </li>
            );
          })}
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
