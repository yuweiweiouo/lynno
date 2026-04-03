# PocketBase Windows Launcher Design

## 目標

提供一支 Windows 11 用的 PowerShell 啟動器，讓使用者手動執行時可以先檢查本機 `localhost:8090` 是否已有 PocketBase 在提供服務；若尚未啟動，則自動在背景啟動 `pocketbase.exe serve`，等待服務可用後開啟管理頁，並在系統匣保留常駐入口。

## 已確認方向

- 啟動方式：手動執行腳本
- 首次執行：若尚未 serve，先啟動 PocketBase，再開啟網頁
- 再次執行：若已在 serve，直接開啟網頁
- 常駐方式：右下角系統匣圖示
- 頁面入口：`http://localhost:8090/_/`

## 設計原則

### 1. 先檢查服務，再決定是否啟動

腳本不以行程名稱判斷是否可用，而是直接檢查 `localhost:8090` 是否可連線。這樣可以避免已有 `pocketbase.exe` 行程但尚未成功 serve，或埠被其他程式占用時做出錯誤判斷。

### 2. 啟動器負責使用體驗，PocketBase 負責服務

`pocketbase.exe` 仍維持原本的 `serve` 模式執行。PowerShell 腳本只處理檢查、啟動、等待、開啟瀏覽器與系統匣互動，不改動 PocketBase 本體設定。

### 3. 保持單檔、低依賴

盡量將邏輯放在一支 `.ps1` 內完成，只使用 Windows 內建 PowerShell 與 .NET 的 `System.Windows.Forms.NotifyIcon`。不引入額外常駐工具，也不要求安裝第三方模組。

## 架構

新增一支例如 `launch-pocketbase.ps1` 的腳本，包含四個責任：

1. 找到腳本所在目錄下的 `pocketbase.exe`
2. 檢查 `http://127.0.0.1:8090/api/health` 或首頁是否可連線
3. 必要時以隱藏視窗方式啟動 `pocketbase.exe serve`
4. 建立系統匣圖示，提供再次開啟管理頁與結束功能

## 行為流程

### 腳本啟動時

1. 取得腳本目錄與 `pocketbase.exe` 路徑
2. 檢查 PocketBase 健康狀態
3. 如果服務未啟動，背景啟動 `pocketbase.exe serve`
4. 輪詢等待服務可用，設定合理 timeout
5. 成功後開啟 `http://localhost:8090/_/`
6. 建立系統匣圖示並進入事件迴圈

### 若服務已存在

1. 不重複啟動第二個 PocketBase
2. 直接開啟 `http://localhost:8090/_/`
3. 仍顯示系統匣圖示，作為之後的入口

## 系統匣互動

最小功能包含：

- `開啟 PocketBase`：開啟管理頁
- `重新檢查服務`：重新確認 `localhost:8090` 是否可用；若不可用則重新啟動
- `結束啟動器`：只關閉 PowerShell 啟動器與系統匣圖示

為避免誤殺非本腳本啟動的 PocketBase 行程，預設不提供粗暴的全域 `taskkill /im pocketbase.exe`。若之後需要「停止 server」功能，應以啟動器自己記錄的 child process 為目標。

## 錯誤處理

- 若找不到 `pocketbase.exe`：跳出明確錯誤視窗並結束
- 若啟動後 timeout 仍無法連線：提示啟動失敗，避免假裝成功
- 若系統已有服務但管理頁打不開：仍回報檢查失敗，不默默吞錯

## 測試策略

由於目前專案沒有 PowerShell 測試基礎，最小可行做法是將可測邏輯拆成幾個函式，並新增 Pester 測試覆蓋：

- URL 健康檢查結果判斷
- 已有服務時不應呼叫啟動命令
- 無服務時應呼叫啟動命令並等待
- 管理頁 URL 組裝正確

整體再以手動驗證確認：首次執行、重複執行、找不到 exe、服務啟動失敗等情境。
