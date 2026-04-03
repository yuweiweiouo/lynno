# Invoice Web Flowbite Admin CMS Redesign Design

## 目標

將 `invoice-web` 的整體 UIUX 重做為以 `flowbite-admin-dashboard` 為基底的淺色專業 CMS / admin dashboard，保留現有 PocketBase 資料流與三個核心工作頁：發票列表、建立發票、廠商管理。

## 已確認方向

- 採用 `flowbite-admin-dashboard` 的資訊架構與視覺語言
- 不直接照搬原始 HTML 模板，改以目前的 SvelteKit + `flowbite-svelte` 技術棧重建
- 範圍涵蓋整個 `invoice-web`，包含共用 layout、頁面骨架、視覺系統與現有前端頁面
- 主題為淺色專業 admin 風格
- 保留現有功能，不擴增新的商業模組

## 設計原則

### 1. 模板語言，產品化落地

保留 Flowbite Admin Dashboard 的側欄、頂欄、統計卡、資料表、表單卡片等語言，但實際內容要貼合發票系統，而不是塞進通用示範區塊。

### 2. 先重構骨架，再統一頁面

改版重點不是單頁換皮，而是先把共用 dashboard shell 建好，再讓各頁面以一致的工作區節奏運作。

### 3. 淺色專業優先

整體以灰白背景、白色卡片、藍色主操作色與細邊框陰影建立層次，維持商務後台的清楚、穩定與高可讀性。

### 4. 不破壞現有行為

保留發票篩選、排序、批次刪除、建立發票、廠商新增、列內編輯、vendor 主檔名稱優先顯示等既有邏輯。

## 共用殼層

### Layout

- 左側固定 sidebar，手機版可切換成 drawer
- 上方 topbar 顯示頁面標題、摘要與主要 CTA
- 主內容區採 dashboard content canvas，而非單張大卡包整頁

### Sidebar

- 顯示品牌與簡短產品描述
- 導覽項目保留 `發票管理`、`廠商管理`
- active 狀態採模板式高亮底色與 icon 支援

### Topbar

- 每頁顯示標題與補充說明
- 在需要時放主要操作，例如 `新增發票`
- 手機版加入 sidebar toggle

## 視覺系統

### 色彩

- App background: 淺灰藍底
- Surface: 白色卡片與稍深的次層背景
- Primary: Flowbite 風格藍色
- Border: 淺灰線框
- Muted text: 中灰藍

### 元件語氣

- 卡片：中等圓角、細邊框、柔和陰影
- 按鈕：主要按鈕維持藍色 CTA，次要按鈕為白底邊框
- 表格：清楚表頭、列 hover、選取列高亮
- 表單：欄位分群、標籤與錯誤訊息位置一致

## 頁面設計

### 發票管理頁

- Header: 標題、摘要、`新增發票`
- Summary cards: 顯示總筆數、當月開立、已選取數等關鍵資訊
- Main workspace: 左側 filter card，右側 results card
- Results card 內含 selection bar、結果摘要與 data table

### 建立發票頁

- Header: 標題、返回清單
- Main area: 主表單卡 + 側邊說明卡
- 廠商 autocomplete 改成更完整的 dashboard dropdown surface
- 提交區固定於主表單底部

### 廠商管理頁

- Header: 標題與主檔摘要
- Quick create card: 新增廠商
- Data table card: 清單、建立時間、列內編輯、批次刪除
- 編輯列進入 active state，維持 inline 編輯流

## 響應式規則

- Desktop: sidebar 固定，主內容使用多欄 grid
- Tablet: sidebar 收斂，摘要卡與主區塊改兩欄或單欄
- Mobile: sidebar 改 drawer，摘要卡改單欄堆疊，表單與篩選保持清楚順序

## 驗證

- 更新現有頁面測試以匹配新的 dashboard 骨架
- 驗證頁面仍保留中文內容與既有行為
- 執行 `npm run test`
- 執行 `npm run check`

## 備註

此設計文件已依本次對話確認方向撰寫；未建立 git commit，因為目前尚未收到提交要求。
