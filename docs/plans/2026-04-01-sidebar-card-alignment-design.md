# Sidebar Card Alignment Design

## Goal

讓左側側邊欄和右側白色卡片區塊使用同一套卡片語言，避免目前側邊欄看起來像另一個元件系統。

## Confirmed Direction

- 側邊欄外框幾乎和主卡片一致
- 白底卡片感要靠陰影、邊框、背景一致性來建立
- 導覽項目的 active / hover 規則保留，只調整外框容器

## Current Problem

目前 `.section-card` 已經是白底、邊框、陰影的卡片語言，但 `.app-sidebar` 仍使用獨立的漸層背景與另一套容器感受，導致切換頁面時左側像是不同設計。

## Design

- 側邊欄容器改用和主卡片一致的白色卡片背景
- 側邊欄沿用同一組邊框顏色與陰影 token
- 側邊欄圓角收斂到和目前整站偏好的較小圓角方向一致
- 不重做 nav item，只讓 nav item 放進統一卡片外框內

## Implementation Notes

- 優先在 `invoice-web/src/routes/layout.css` 收斂 sidebar 與 section card 的外框規則
- `+layout.svelte` 不需要改結構，除非 class 需要對齊
- 用回歸測試鎖住 sidebar card surface 的樣式鉤子
