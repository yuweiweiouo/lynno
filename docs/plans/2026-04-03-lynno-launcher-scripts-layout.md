# Lynno Launcher Scripts Layout Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 把 Lynno 的 `ps1` 與 `vbs` 啟動腳本搬進 `scripts/`，並保留根目錄 `啟動.cmd` 作為穩定雙擊入口。

**Architecture:** 保留根目錄入口檔不動使用方式，只把實作腳本搬到 `scripts/`。透過測試先鎖住入口引用與 project root 推導，再做最小路徑調整，最後實際驗證雙擊鏈仍能成功啟動 Lynno。

**Tech Stack:** PowerShell 7、VBScript、CMD、Pester

---

### Task 1: 鎖住新的入口引用

**Files:**
- Modify: `tests/launch-pocketbase.Tests.ps1`
- Modify: `啟動.cmd`
- Modify: `scripts/launch-pocketbase.vbs`

**Step 1: Write the failing test**

新增或更新測試，確認：

- `tests/launch-pocketbase.Tests.ps1` 會從 `scripts/launch-pocketbase.ps1` 載入腳本
- `launch-pocketbase.vbs` 內容包含 `pwsh.exe`
- `啟動.cmd` 內容指向 `scripts\launch-pocketbase.vbs`

**Step 2: Run test to verify it fails**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: FAIL，因為檔案尚未搬移且入口路徑尚未調整。

**Step 3: Write minimal implementation**

調整入口測試與根目錄 `啟動.cmd` 的相對路徑，並把 `vbs` 搬到 `scripts/`。

**Step 4: Run test to verify it passes**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: PASS.

### Task 2: 搬移 PowerShell 腳本並修正 project root

**Files:**
- Move: `launch-pocketbase.ps1` to `scripts/launch-pocketbase.ps1`
- Modify: `scripts/launch-pocketbase.ps1`
- Modify: `tests/launch-pocketbase.Tests.ps1`

**Step 1: Write the failing test**

補上或更新測試，讓它們期待：

- `Get-PocketBasePaths` 回傳 project root 下的 `pocketbase.exe`
- 現有開頁、停止 server、系統匣等測試都仍從 `scripts/launch-pocketbase.ps1` 執行

**Step 2: Run test to verify it fails**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: FAIL，因為搬移後預設 `BaseDirectory` 還會指到錯誤位置。

**Step 3: Write minimal implementation**

在 `scripts/launch-pocketbase.ps1` 內加入 project root 推導，讓 `pocketbase.exe`、working directory 與停止行程邏輯都指回根目錄。

**Step 4: Run test to verify it passes**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: PASS.

### Task 3: 驗證雙擊入口鏈

**Files:**
- Verify: `啟動.cmd`
- Verify: `scripts/launch-pocketbase.vbs`
- Verify: `scripts/launch-pocketbase.ps1`

**Step 1: Run automated tests**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: PASS.

**Step 2: Run the root launcher**

Run: `Start-Process -FilePath ".\啟動.cmd"`
Expected: 能透過根目錄入口成功拉起 `pwsh` 與 `pocketbase.exe`，並保留原本 Lynno 行為。

**Step 3: Verify the web entry**

Run: `pwsh -NoProfile -Command "try { (Invoke-WebRequest -Uri 'http://127.0.0.1:8090/' -TimeoutSec 4).StatusCode } catch { 'offline' }"`
Expected: `200`.

**Step 4: Commit**

Do not commit automatically in this session unless the user explicitly asks.
