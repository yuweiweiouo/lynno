# Dashboard Routing Refinement Design

## Goal

將首頁從發票列表改為主控版，並把發票管理獨立成真正的工作頁，讓列表頁專注於篩選與表格，不再被摘要卡佔空間。

## Approved Changes

- `/` 改成主控版頁面
- `/invoices` 改成發票管理頁面
- `全部發票 / 本月開立 / 可見廠商 / 已選取` 等摘要資訊移到主控版
- 發票管理頁的篩選器改成表格上方的橫向 filter bar
- 全站卡片、按鈕、輸入框、topbar、table shell 的圓角收斂，不要再維持目前偏圓的 dashboard 風格

## Information Architecture

### Main Navigation

- 主控版
- 發票管理
- 廠商管理

### Home Dashboard

- 顯示摘要卡與必要的快速入口
- 不放教學文案、不放規格說明
- 保持簡潔，作為總覽頁

### Invoice Management

- 頁首只保留標題與 `新增發票`
- 篩選器放在上方橫向排列
- 下方保留批次刪除與資料表
- 列表視覺密度優先，不再使用側邊欄篩選

## Layout Rules

### Dashboard Home

- 使用卡片式摘要區塊
- 快速入口可連到 `發票管理` 與 `建立發票`
- 桌機 2-4 欄卡片，手機自動堆疊

### Invoice Filter Bar

- 採上方 card 容器包住篩選器
- 桌機版優先單列橫向，空間不足時自動換到第二列
- `重設篩選` 放在同區塊右側或最後一格

## Visual Direction

- 保留淺色專業 admin 語言
- 全站圓角由目前的大圓角收斂成中小圓角
- table 與 filter bar 之間保持清楚層級，但不要過度裝飾

## Verification

- 更新現有 route tests 的匯入路徑與結構斷言
- 執行 `npm run check`
- 執行 `npm run build`
- 若 browser tests 環境限制仍存在，明確記錄狀態
