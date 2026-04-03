# Header And Toast Refinement Design

## Goal

消除管理頁的重複標題，並將建立發票頁目前過於土法煉鋼的通知元件改為與整體介面一致的 Flowbite 風格 toast。

## Approved Changes

- `dashboard-topbar` 不再顯示頁名
- 每頁只保留內容區單一 `h1`
- `topbar` 退成純工具列層，只保留 mobile menu toggle 與必要空間
- 建立發票頁的成功 / 失敗通知改用 `flowbite-svelte` 內建 toast

## UI Rules

### Header

- `主控版`、`發票管理`、`廠商管理` 僅在內容區 header 顯示一次
- `topbar` 不再重複顯示相同頁名
- `topbar` 維持低存在感，避免搶走頁面主內容層級

### Toast

- 保留右上角通知位置
- 成功與錯誤狀態共用同一套 Flowbite toast 樣式
- 表單欄位錯誤仍留在欄位下方，不用 toast 取代 validation
- 列表頁的批次刪除 / 讀取錯誤仍維持頁內狀態條，不全部改成 toast

## Verification

- 更新建立發票頁測試，確認通知與頁面 header 結構仍有效
- 執行 `npm run check`
- 執行 `npm run build`
