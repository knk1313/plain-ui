import { useState } from "react";
import {
  Button, Checkbox, ConfirmDialog, ItemRange, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, useToast,
} from "../../../components/index.js";
import { formatNumber } from "../../../lib/number.js";
import { deletePermanently, formatDate, restoreFromTrash, useTrash } from "./data.js";
import { focusMain } from "./router.js";

// ゴミ箱。docs/scenario.md の「同じ操作をくり返す場面」の、ゴミ箱を片付けるシナリオから、タイトルと削除した日を出し、選んだものをまとめて元に戻すか、完全に削除する。
// 残りをすべて片付ける手順（シナリオの手順4）には、全件への操作の「ゴミ箱を空にする」を置く。
// 複数選択とまとめての操作は docs/list/toolbar.md の「複数選択とまとめての操作」に沿う。
// 見本のゴミ箱は1ページ（50件）に収まるので、ページ送りと「すべてのn件を選ぶ」は置かない

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export function Trash() {
  const items = useTrash();
  const toast = useToast();
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  // 確認のダイアログで消す項目。開いたときの選択（ゴミ箱を空にするときは全件）を持ち、消した後に閉じるまでの間もタイトルの件数を変えない。
  // all は、ゴミ箱を空にする（全件への操作）か
  const [confirming, setConfirming] = useState<{ ids: readonly number[]; all: boolean } | null>(null);

  // ほかの画面で中身が変わったときに、なくなった項目を選んだままにしない
  const selectedIds = items.filter(d => selected.has(d.id)).map(d => d.id);
  const count = selectedIds.length;
  const all = items.length > 0 && count === items.length;
  const some = count > 0 && !all;

  const toggle = (id: number) =>
    setSelected(s => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  // 見出しのチェックボックスで選ぶのは、今のページの行だけ（LIST-007）
  const toggleAll = () => setSelected(all ? new Set() : new Set(items.map(d => d.id)));
  const clear = () => {
    setSelected(new Set());
    // 押したボタンが消えるので、フォーカスを本文へ移す
    focusMain();
  };

  // 元に戻すのは取り消せる軽い操作なので、確認せずに実行する（docs/interaction/before.md の INTERACTION-001）
  const restore = () => {
    restoreFromTrash(selectedIds);
    toast(`${formatNumber(count)}件のドキュメントを元に戻しました。`);
    clear();
  };

  // 完全な削除は取り消せないので、件数を書いた確認のダイアログを出す（LIST-008、INTERACTION-002）
  const remove = async () => {
    // 見本なので、外の API は呼ばずに待つだけにする
    if (!confirming) return;
    await wait(800);
    deletePermanently(confirming.ids);
    // ダイアログを開いている間に出すので、押さなくてよいトーストにする（docs/components/toast.md）
    toast(`${formatNumber(confirming.ids.length)}件のドキュメントを完全に削除しました。`);
    setSelected(new Set());
  };

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold leading-normal">ゴミ箱</h1>
          {/* 全件への操作。中身を確かめずに、すべてを片付ける（docs/scenario.md の「同じ操作をくり返す場面」）。
              取り消せないので、件数を書いた確認のダイアログを出す。空のときは、することがないので置かない */}
          {items.length > 0 && (
            <Button variant="danger" className="ml-auto" onClick={() => setConfirming({ ids: items.map(d => d.id), all: true })}>
              ゴミ箱を空にする
            </Button>
          )}
        </div>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">ゴミ箱のドキュメントは、30日後に完全に削除されます。それまではゴミ箱から元に戻せます。</p>
      </section>

      <section aria-label="ゴミ箱のドキュメント" className="space-y-4">
        {/* まとめての操作のバー。検索と絞り込みを置かない画面なので、一覧の上の1段目をこのバーにする。
            件数の文は選ぶたびに読み上げられるよう、role="status" の要素を、何も選んでいないときも空のまま置いておく。
            ボタンが出たときに一覧が下へずれないよう、ボタンの高さ（44px）を初めから取っておく */}
        <div className="flex min-h-11 flex-wrap items-center gap-2">
          <p role="status" className="text-sm font-medium">{count > 0 ? `${formatNumber(count)}件を選択中` : ""}</p>
          {count > 0 && (
            <>
              <Button onClick={restore}>元に戻す</Button>
              <Button variant="danger" onClick={() => setConfirming({ ids: selectedIds, all: false })}>完全に削除する</Button>
              <Button variant="muted" size="sm" onClick={clear}>選択を解除する</Button>
            </>
          )}
          <ItemRange total={items.length} page={1} pageSize={50} className="ml-auto" />
        </div>

        {items.length === 0 ? (
          // 片付け終えた状態。次にすることはないので、操作のボタンは置かない
          <p className="py-8 text-center">ゴミ箱は空です。</p>
        ) : (
          <>
            {/* 置き場所の幅が足りるときは表にする。選ぶチェックボックスは先頭の列に置く */}
            <div className="hidden @2xl:block">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell className="w-0">
                      <Checkbox aria-label="このページのすべてを選ぶ" checked={all} indeterminate={some} onChange={toggleAll} />
                    </TableHeaderCell>
                    <TableHeaderCell>タイトル</TableHeaderCell>
                    <TableHeaderCell>削除した日</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map(item => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Checkbox aria-label={`「${item.title}」を選ぶ`} checked={selected.has(item.id)} onChange={() => toggle(item.id)} />
                      </TableCell>
                      <TableCell className="min-w-48">{item.title}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(item.deletedAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {/* 幅が足りないときは縦並びの一覧にし、チェックボックスを各項目の左端に置く。見出しの行がないので、すべて選ぶを一覧の上に置く */}
            <div className="space-y-2 @2xl:hidden">
              <Checkbox checked={all} indeterminate={some} onChange={toggleAll} className="ml-4">すべて選ぶ</Checkbox>
              <ul className="divide-y border-y">
                {items.map(item => (
                  <li key={item.id} className="flex items-start gap-4 px-4 py-2">
                    {/* タイトルの1行目の高さに揃える（docs/layout/alignment.md の並びの揃え） */}
                    <span className="flex h-lh items-center">
                      <Checkbox aria-label={`「${item.title}」を選ぶ`} checked={selected.has(item.id)} onChange={() => toggle(item.id)} />
                    </span>
                    <div className="min-w-0 space-y-2">
                      <p>{item.title}</p>
                      <p className="text-sm text-muted-foreground">削除した日：{formatDate(item.deletedAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={confirming !== null}
        onClose={() => {
          setConfirming(null);
          // 削除した後は、開いたボタンが消えているので、フォーカスを本文へ移す
          focusMain();
        }}
        // 全件のときは、選んだものだけでなく、ゴミ箱のすべてが対象だと分かるように書く（LIST-008）
        title={
          confirming?.all
            ? `ゴミ箱の${formatNumber(confirming.ids.length)}件のドキュメントをすべて完全に削除しますか？`
            : `${formatNumber(confirming?.ids.length ?? count)}件のドキュメントを完全に削除しますか？`
        }
        description="完全に削除すると元に戻せません。"
        confirmLabel={confirming?.all ? "ゴミ箱を空にする" : "完全に削除する"}
        pendingLabel="削除中"
        confirmVariant="danger"
        onConfirm={remove}
      />
    </div>
  );
}
