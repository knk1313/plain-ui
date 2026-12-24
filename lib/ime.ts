/**
 * かな漢字の変換に使っているキーか。変換中のキーは変換に任せ、部品の操作に使わない（docs/a11y.md の A11Y-016）。
 * Safari は、変換を確定した Enter や取り消した Esc の keydown を compositionend の後に送り、isComposing を false にするため、
 * 変換中のキーを示す keyCode 229 でも見分ける。React のイベントでは nativeEvent を渡す
 */
export function isImeKey(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229;
}
