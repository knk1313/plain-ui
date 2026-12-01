# フォーム

このドキュメントでは、フォームの入力を確かめる時機とエラーを消す時機、送信したときの複数のエラー、保存していない変更、長いフォームの分け方、送信中と送信後、入力欄に添える情報の使い分けを決める。

入力欄の描き方（ラベル、必須の示し方、エラーを出す位置、入力欄の種類）と、通知や確認のダイアログの部品は [components.md](./components.md) に書く。エラーや通知の文言は [writing.md](./writing.md) に書く。送信のボタンを押せるまま残す決まりは、[interaction/states.md](./interaction/states.md) の「理由を書かずに押せなくしない」に書く。フォームに限らない、処理中と結果の示し方は、[interaction/pending.md](./interaction/pending.md)（処理中）と [interaction/result.md](./interaction/result.md)（結果と復帰）に書く。

話題ごとに、本文の節と、それに関わる禁止事項を `docs/form/` の1つのファイルにまとめて書く。このファイルは索引とし、下の見出しから各ファイルへ移る。決まりの名前（`FORM-001` など）は、移した後も変えていない。名前で探すときは、`docs/form/` の中を探す。

## 入力を確かめる時機

[form/validation-timing.md](./form/validation-timing.md) に書く。

## エラーを消す時機

[form/clearing-errors.md](./form/clearing-errors.md) に書く。

## エラーと読み上げ

[form/error-announcement.md](./form/error-announcement.md) に書く。

## 送信したときのエラー

[form/submit-errors.md](./form/submit-errors.md) に書く。

## 保存していない変更

[form/unsaved-changes.md](./form/unsaved-changes.md) に書く。閉じる前の確認は `Dialog` の `dirty` で、画面を離れるときの確認は `useUnsavedChanges` で出す。

## 長いフォームの分け方

[form/long-forms.md](./form/long-forms.md) に書く。

## 送信中と送信後

[form/submitting.md](./form/submitting.md) に書く。

## プレースホルダ、初期値、補足の説明

[form/placeholder.md](./form/placeholder.md) に書く。
