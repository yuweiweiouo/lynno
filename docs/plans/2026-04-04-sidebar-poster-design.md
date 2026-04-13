# Sidebar Poster Design

## Summary

在 Lynno 前台左側 sidebar 底部加入一張裝飾海報卡片，使用使用者指定的圖片 `C:\Users\yuweiwei\Downloads\1-1.png`。卡片定位為純視覺裝飾，不承擔功能入口。

## Goals

- 讓 sidebar 底部有明確的視覺裝飾。
- 保持既有選單可讀性與操作優先順序。
- 圖片盡量完整顯示，必要時允許少量裁切。

## Non-Goals

- 不新增點擊互動。
- 不改動路由、資料流或頁面功能。
- 不把整張圖改成滿版背景。

## Proposed Approach

在 `frontend/src/layouts/index.vue` 的 sidebar 中，將現有 logo + menu 結構延伸為：

- 頂部 logo
- 中段 menu scrollbar
- 底部 poster card

poster card 採用小卡片海報形式：

- 固定高度約 `120px` 到 `150px`
- 與 sidebar 內距對齊
- 圓角、微陰影、隱藏溢出
- 圖片使用 `object-fit: cover`
- 以淡遮罩壓一下高亮區，避免過度搶眼

## Asset Handling

將使用者提供的圖片放入前端可引用位置，避免執行時依賴使用者下載資料夾。實作時可放在 `frontend/src/assets/` 或 Vite 可處理的等價位置。

## Testing

- 前端建置：`cd frontend && npm run build`
- 手動檢查：
  - sidebar 底部有海報卡片
  - 選單沒有被擠壞
  - 圖片視覺上盡量完整、僅少量裁切
  - 窄視窗下版面仍正常

## Recommended Next Step

撰寫 implementation plan，將圖片資產納入前端，並在 layout + 全域樣式中完成 sidebar 底部海報卡片。
