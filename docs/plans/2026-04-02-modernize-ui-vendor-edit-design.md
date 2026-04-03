# Invoice Web Modern UI And Vendor Edit Design

## 目標

把 `invoice-web` 從目前偏粉藍柔和的管理介面，調整成冷白、極簡、專業的 SaaS 風格，同時在廠商管理頁補上可直接編輯 `name` 的能力。

## 已確認方向

- 視覺風格：冷白極簡 SaaS
- 整體感受：現代、專業、低疲勞
- 導覽架構：保留現有左側導覽
- 廠商編輯：表格內直接編輯

## 現況問題

- 全站配色以粉藍漸層為主，視覺辨識度有，但長時間操作容易疲勞。
- 卡片、導覽、按鈕與表格的圓角與裝飾偏柔軟，專業感不足。
- 廠商管理頁只有新增與刪除，缺少最基本的名稱修正流程。

## 推薦方案

採用「保留架構、重做視覺 token、局部加強資訊層次、在廠商列表提供列內編輯」的最小風險重整。

這個方案不改資料模型、不重做頁面資訊架構，只更新共用樣式與必要互動，因此能在短時間內把整體質感拉到比較成熟的產品語言。

## 視覺設計

### 色彩

- 背景改為冷白與淺灰階，不再使用粉色點綴。
- 主要強調色改為低彩度藍灰，用於主要按鈕、焦點與選取態。
- 文字改用深藍灰與中灰，提升可讀性與專業感。
- 危險操作保留紅色語意，但降低飽和度，避免過度刺眼。

### 元件語言

- 卡片：更乾淨的白底、較淡的陰影、略收斂的圓角。
- 側邊欄：從裝飾性卡片改為清楚導覽容器，active 狀態以深色文字搭配淡藍底呈現。
- 表單：輸入框改成偏中性的面板質感，focus ring 明確但不浮誇。
- 表格：表頭更清楚、列 hover 更克制、整體對比更穩定。

## 互動設計

### 廠商管理頁

- 每列新增編輯動作。
- 點擊編輯後，該列 `name` 轉為輸入框，可直接修改。
- 提供儲存與取消操作，避免誤改。
- 儲存成功後保留在列表內，並更新成功訊息。
- 若名稱空白，直接在頁面上顯示錯誤狀態，不送出請求。

### 邊界

- 同時間只允許編輯一列，避免狀態複雜化。
- 不新增 modal，不引入額外複雜流程。
- 刪除流程維持現況。

## 實作方式

- 在 `invoice-web/src/routes/layout.css` 重做主要色票與共用樣式 class。
- 在 `invoice-web/src/routes/+layout.svelte` 微調品牌區與導覽層次。
- 在 `invoice-web/src/routes/+page.svelte` 與 `invoice-web/src/routes/vendors/+page.svelte` 套用新的共用視覺語言。
- 在 `invoice-web/src/routes/vendors/+page.svelte` 新增 vendor name 列內編輯狀態與更新 API 呼叫。
- 在 `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts` 補上編輯互動測試。

## 驗證

- `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
- `npm run test -- src/routes/invoice-page.svelte.test.ts`
- `npm run check`

## 不做的事

- 不新增 dark mode。
- 不重做路由結構。
- 不改變發票與廠商資料結構。
- 不抽出大型 UI component library。
