# Sidebar Poster Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在 Lynno 左側 sidebar 底部加入一張使用指定圖片的裝飾海報卡片。

**Architecture:** 將指定圖片納入前端資產，於 `layouts/index.vue` 的 sidebar 結構底部新增 poster 區塊，並在全域樣式內定義卡片外觀、遮罩與窄版相容性。整體只做展示，不新增互動。

**Tech Stack:** Vue 3、Vite、SCSS、Element Plus

---

### Task 1: Add sidebar poster card

**Files:**
- Create: `frontend/src/assets/sidebar-poster.png`
- Modify: `frontend/src/layouts/index.vue`
- Modify: `frontend/src/styles/index.scss`

**Step 1: Write the failing test/build signal**

本專案目前沒有現成的 Vue 元件測試框架覆蓋 layout 視覺，因此這次以最小可驗證訊號為主：先在 `index.vue` 引用一個尚不存在的資產路徑，讓建置失敗，確認 build 真的會檢查這條資產與模板路徑。

例如暫時加入：

```ts
import sidebarPoster from "@/assets/sidebar-poster.png";
```

但先不要建立檔案。

**Step 2: Run build to verify it fails**

Run: `cd frontend && npm run build`
Expected: FAIL because `@/assets/sidebar-poster.png` does not exist yet.

**Step 3: Write minimal implementation**

1. 將 `C:\Users\yuweiwei\Downloads\1-1.png` 複製為 `frontend/src/assets/sidebar-poster.png`
2. 在 `frontend/src/layouts/index.vue`：
   - import 圖片
   - 在 sidebar 結構中，於 `el-scrollbar` 後新增 poster card 區塊
3. 在 `frontend/src/styles/index.scss`：
   - 讓 `.aside-box` 維持 column layout
   - poster card 固定在 sidebar 底部
   - 設定圓角、陰影、遮罩、`object-fit: cover`
   - 必要時加入窄版下的高度縮減或隱藏規則

最小模板方向：

```vue
<div class="sidebar-poster">
  <img :src="sidebarPoster" alt="Sidebar poster" class="sidebar-poster__image" />
</div>
```

**Step 4: Run build to verify it passes**

Run: `cd frontend && npm run build`
Expected: PASS

**Step 5: Manual verification**

啟動前台後檢查：

- sidebar 底部有海報卡片
- 選單沒有被擠壞
- 圖片以「盡量完整、必要時少量裁切」呈現
- 窄視窗下版面仍可接受

**Step 6: Commit**

```bash
git add frontend/src/assets/sidebar-poster.png frontend/src/layouts/index.vue frontend/src/styles/index.scss
git commit -m "feat: add sidebar poster decoration"
```
