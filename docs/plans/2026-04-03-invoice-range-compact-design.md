# Invoice Range And Compact UI Design

## Goal

把發票頁的 `開立月份 / 付款月份 / 建立月份` 從單月篩選改成區間篩選，同時把整體 UI 密度收斂成更 compact 的 admin 工具風格。

## Approved Changes

- `開立月份` 改成 `開立從` / `開立到`
- `付款月份` 改成 `付款從` / `付款到`
- `建立月份` 改成 `建立從` / `建立到`
- 區間比較採含起訖邏輯
- 任一端空白代表該端不限制
- `重設篩選` 後，`開立從` 回到本月，其他月份欄位清空
- 發票頁 filter bar 重新排版以容納 6 個月份欄位
- 全站往更 compact 的 admin 密度收斂

## Compact Direction

- page gap 變小
- page header gap 變小
- card padding 變小
- filter grid gap 變小
- input / button 高度變矮
- table row 垂直空間縮短
- selection bar 與狀態訊息縮短

## Verification

- 更新 `invoice-page.svelte.test.ts` 的月份篩選與 reset 斷言
- 執行 `npm run check`
- 執行 `npm run build`
