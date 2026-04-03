# Vendors List-First Design

## Goal

讓廠商管理頁一進來就直接看到列表，不再先被統計卡與大塊新增區塊擋住主要工作區。

## Approved Changes

- 移除廠商頁的 `全部廠商 / 已選取` 統計區
- 頁首改成 `廠商管理` + 右上 `新增廠商` 入口
- 快速新增不再佔據列表前方的大卡片
- 首屏優先顯示廠商資料表

## Layout

- 頁首保留單一標題與右上操作
- `新增廠商` 採輕量展開區塊
- 資料表卡成為首屏主體
- 批次刪除與 inline edit 保留在列表區域內

## Verification

- 更新 vendors page 測試以對齊列表優先結構
- 執行 `npm run check`
- 執行 `npm run build`
