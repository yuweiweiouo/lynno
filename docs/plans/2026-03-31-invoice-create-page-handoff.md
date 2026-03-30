# Invoice Create Page Handoff

## 目前進度

- 已建立 `invoice-web` SvelteKit 專案
- 已改成 `adapter-static`，build 輸出到 `pb_public`
- 已加入 Tailwind CSS
- 已初始化 `shadcn-svelte`
- 已加入 `button`、`card`、`input`、`label`
- 已加入 Vitest browser/component 測試骨架
- 已安裝 `pocketbase` JS SDK
- `src/routes/+page.svelte` 已從預設 welcome 頁改成建立發票表單雛型

## 已確認事項

### 1. 本機 Node 24 會讓 SvelteKit/Vite 原生崩潰

證據：

- `npm run build` / `npm run check` 在原本的 Node 24 會直接 exit `-1073740791`
- 同一份專案改用 `node@22` 執行則可正常 `sync` / `check` / `build`

已做處理：

- `invoice-web/package.json` 的 `dev` / `build` / `preview` / `prepare` / `check` / `test:unit` 都改成透過 `npx -p node@22 node ...` 執行

### 2. Playwright browser 已安裝

- 已執行 `npx playwright install chromium`

## 目前卡住點

`src/routes/invoice-page.svelte.test.ts` 還有 1 個測試沒過：

- `submits normalized invoice payload and shows success message`

現象：

- 測試 submit 後，頁面底部確實有顯示一個狀態 `<p>`
- 但文字不是預期的 `建立成功：abc123`
- 代表 submit 已觸發，但目前還不知道是：
  - 驗證沒過
  - PocketBase mock 沒有吃到
  - 還是狀態文字變成其他錯誤內容

## 為了明天診斷先留下的暫時紀錄

`src/routes/invoice-page.svelte.test.ts` 目前多了一行暫時診斷：

```ts
console.log('status:', await page.locator('form p').textContent());
```

明天第一步先跑測試，把這行 console 的實際輸出讀出來，再決定修哪裡。

## 明天建議第一步

在 `invoice-web` 目錄執行：

```bash
npm test -- src/routes/invoice-page.svelte.test.ts --project client
```

先看 console 印出的 `status:` 是什麼。

## 明天優先順序

1. 讀出 `status:` 診斷文字
2. 修掉最後 1 個 component test
3. 跑完整 `npm test`
4. 跑 `npm run check`
5. 跑 `npm run build`
6. 新增 PocketBase migration，開放 `invoice.createRule`
7. 手動驗證本地建立發票

## 目前主要變更檔案

- `invoice-web/package.json`
- `invoice-web/package-lock.json`
- `invoice-web/src/routes/+page.svelte`
- `invoice-web/src/routes/invoice-page.svelte.test.ts`
- `docs/plans/2026-03-31-invoice-create-page-design.md`
- `docs/plans/2026-03-31-invoice-create-page.md`

## 注意

- `pb_data/*` 目前有資料庫相關變動，這不是這次前端功能的重點，先不要動
- 還沒新增 `invoice` 的 PocketBase rule migration
- 還沒做最後手動建立發票驗證
