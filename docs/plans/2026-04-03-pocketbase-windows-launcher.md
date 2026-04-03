# PocketBase Windows Launcher Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 建立一支 Windows 11 PowerShell 啟動器，能檢查 PocketBase 是否已在 `localhost:8090` 提供服務，必要時背景啟動 `pocketbase.exe serve`，並自動開啟管理頁與常駐系統匣。

**Architecture:** 將腳本拆成可測的 service-check、process-start、browser-open 與 tray-setup 幾個函式，主流程只負責串接。先用 Pester 對服務判斷與啟動決策寫失敗測試，再補上最小 PowerShell 實作，最後用手動執行驗證系統匣與實際 PocketBase 行為。

**Tech Stack:** PowerShell 5.1+、.NET Windows Forms、PocketBase、Pester

---

### Task 1: 建立啟動器測試骨架

**Files:**
- Create: `tests/launch-pocketbase.Tests.ps1`
- Create: `launch-pocketbase.ps1`

**Step 1: Write the failing test**

在 `tests/launch-pocketbase.Tests.ps1` 建立最小 Pester 測試，先覆蓋：

- `Test-PocketBaseServer` 在健康檢查成功時回傳 `true`
- `Test-PocketBaseServer` 在 request 失敗時回傳 `false`
- `Ensure-PocketBaseServer` 在服務已存在時不呼叫啟動命令
- `Ensure-PocketBaseServer` 在服務不存在時會呼叫啟動命令

**Step 2: Run test to verify it fails**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: FAIL，因為 `launch-pocketbase.ps1` 尚未提供對應函式。

**Step 3: Write minimal implementation**

在 `launch-pocketbase.ps1` 先加入可被 dot-source 的函式骨架：

- `Get-PocketBasePaths`
- `Test-PocketBaseServer`
- `Start-PocketBaseServer`
- `Ensure-PocketBaseServer`
- `Open-PocketBaseAdmin`

先只實作到能讓測試判斷啟動決策。

**Step 4: Run test to verify it passes**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: PASS.

### Task 2: 補上等待與網址開啟行為

**Files:**
- Modify: `tests/launch-pocketbase.Tests.ps1`
- Modify: `launch-pocketbase.ps1`

**Step 1: Write the failing test**

新增測試覆蓋：

- `Wait-PocketBaseServer` 在 timeout 前偵測到服務可用時回傳成功
- `Open-PocketBaseAdmin` 開啟 `http://localhost:8090/_/`
- `Ensure-PocketBaseServer -OpenAdmin` 在首次啟動後會開啟管理頁

**Step 2: Run test to verify it fails**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: FAIL，因為等待與開頁函式尚未完整。

**Step 3: Write minimal implementation**

加入等待輪詢、timeout 與開啟瀏覽器函式，維持最小參數與單一路徑，不額外做可配置化。

**Step 4: Run test to verify it passes**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: PASS.

### Task 3: 加入系統匣 UI 與主程式入口

**Files:**
- Modify: `launch-pocketbase.ps1`

**Step 1: Write the failing test**

如果可測性允許，新增一個最小測試檢查 `Start-Launcher` 在 `-NoTray` 模式下能完成主流程，不進入 UI 事件迴圈。

**Step 2: Run test to verify it fails**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: FAIL if the entry flow is not wired.

**Step 3: Write minimal implementation**

在腳本中加入：

- `New-PocketBaseTrayIcon`
- `Show-ErrorMessage`
- `Start-Launcher`

主流程啟動時先 `Ensure-PocketBaseServer`，再開啟管理頁，最後建立系統匣圖示並用 Windows Forms message loop 維持常駐。

**Step 4: Run test to verify it passes**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: PASS，或至少既有測試仍全部 PASS。

### Task 4: 手動驗證真實 PocketBase 行為

**Files:**
- Verify: `launch-pocketbase.ps1`
- Verify: `pocketbase.exe`

**Step 1: 驗證首次啟動**

Run: `pwsh -ExecutionPolicy Bypass -File .\launch-pocketbase.ps1`
Expected: 若 `localhost:8090` 尚未提供服務，腳本會啟動 PocketBase、成功開啟 `http://localhost:8090/_/`，並出現系統匣圖示。

**Step 2: 驗證重複執行**

Run the same command again.
Expected: 不重複啟動第二個 PocketBase，直接開啟管理頁。

**Step 3: 驗證錯誤路徑**

暫時模擬找不到 `pocketbase.exe` 或占用錯誤埠的情境。
Expected: 顯示明確錯誤，不誤報成功。

### Task 5: 完整驗證與差異檢查

**Files:**
- Verify: `launch-pocketbase.ps1`
- Verify: `tests/launch-pocketbase.Tests.ps1`
- Verify: `docs/plans/2026-04-03-pocketbase-windows-launcher-design.md`
- Verify: `docs/plans/2026-04-03-pocketbase-windows-launcher.md`

**Step 1: Run automated tests**

Run: `pwsh -NoProfile -Command "Invoke-Pester -Path ./tests/launch-pocketbase.Tests.ps1"`
Expected: PASS.

**Step 2: Run manual launcher verification**

Run: `pwsh -ExecutionPolicy Bypass -File .\launch-pocketbase.ps1`
Expected: PocketBase service and tray behavior work as designed.

**Step 3: Review final diff**

Run: `git diff -- launch-pocketbase.ps1 tests/launch-pocketbase.Tests.ps1 docs/plans/2026-04-03-pocketbase-windows-launcher-design.md docs/plans/2026-04-03-pocketbase-windows-launcher.md`
Expected: only launcher, tests, and docs changes.

**Step 4: Commit**

Do not commit automatically in this session unless the user explicitly asks.
