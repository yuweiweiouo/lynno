# Row Selection Design

## Goal

讓發票與廠商列表可以直接點整列切換選取，不再要求使用者一定要點最左側 checkbox。

## Approved Changes

- 發票列表整列可點選
- 廠商列表整列可點選
- `checkbox`、`button`、`input`、`select`、`textarea`、`a` 等互動元件點擊時，不觸發整列選取
- 已選取 row 保持高亮

## Interaction Rules

- 點 row 空白處或一般 cell 文字：切換該筆選取狀態
- 點 checkbox：只走 checkbox 原本邏輯
- 點廠商頁的 `編輯 / 儲存 / 取消`：不切換選取
- 點編輯中的輸入框：不切換選取

## Verification

- 更新 invoice / vendors 測試，改成可透過點 row 文字觸發選取
- 執行 `npm run check`
- 執行 `npm run build`
