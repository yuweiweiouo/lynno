# Lynno Launcher Scripts Layout Design

## 目標

把 `launch-pocketbase.ps1` 與 `launch-pocketbase.vbs` 從專案根目錄搬到 `scripts/`，同時保留根目錄的 `啟動.cmd` 當成雙擊入口，確保使用者操作方式不變。

## 已確認方向

- 根目錄保留 `啟動.cmd`
- `launch-pocketbase.ps1` 搬到 `scripts/launch-pocketbase.ps1`
- `launch-pocketbase.vbs` 搬到 `scripts/launch-pocketbase.vbs`
- 所有相依路徑一起修正，避免雙擊入口中斷

## 設計原則

### 1. 雙擊入口不變

使用者仍然只需要雙擊根目錄的 `啟動.cmd`。這個檔案只負責把控制權轉交給 `scripts/launch-pocketbase.vbs`。

### 2. 腳本邏輯集中在 scripts/

PowerShell 與 VBS 的實作檔統一放進 `scripts/`，讓根目錄保留給主要應用檔案與使用者入口，避免專案根目錄持續堆積工具腳本。

### 3. 專案根目錄仍是 PocketBase 執行基準

雖然腳本搬到 `scripts/`，但 `pocketbase.exe` 仍位於專案根目錄。PowerShell 腳本必須把「專案根目錄」與「腳本所在目錄」分開處理，才能正確找到 `pocketbase.exe`、設定 working directory，並精準停止對應行程。

## 路徑設計

### 根目錄入口

- `啟動.cmd` 改為執行 `"%~dp0scripts\launch-pocketbase.vbs"`

### VBS 入口

- `scripts/launch-pocketbase.vbs` 直接以自身所在資料夾找到同層的 `launch-pocketbase.ps1`
- 持續使用 `pwsh.exe` 啟動，避免回退到 `powershell.exe` 造成中文腳本解析問題

### PowerShell 內部路徑

- 腳本新增明確的 project root 推導
- `$PSScriptRoot` 代表 `scripts/`
- project root 代表上一層，也就是 PocketBase 根目錄
- `Get-PocketBasePaths` 預設應回傳 project root 下的 `pocketbase.exe`

## 測試策略

- Pester 測試改為從 `tests/` 載入 `scripts/launch-pocketbase.ps1`
- 補一個入口測試，確認 `launch-pocketbase.vbs` 仍使用 `pwsh.exe`
- 補一個入口測試，確認 `啟動.cmd` 指向 `scripts/launch-pocketbase.vbs`
- 跑完整 launcher 測試後，再做一次實際 `啟動.cmd` 雙擊鏈驗證
