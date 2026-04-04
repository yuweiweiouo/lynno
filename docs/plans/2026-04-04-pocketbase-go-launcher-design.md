# PocketBase Go Launcher Design

## Summary

將原本 `scripts/launch-pocketbase.ps1` 與 `scripts/launch-pocketbase.vbs` 的 Windows 啟動流程，改為 `cmd/` 內的 Go 應用程式直接內嵌 PocketBase。最終交付物是一個可雙擊啟動的 Windows `.exe`，不再依賴外部 `pocketbase.exe` 或 PowerShell 腳本。

## Goals

- 將現有 `scripts/` 的完整體驗搬進 Go 執行檔。
- 直接使用 `github.com/pocketbase/pocketbase` 啟動服務。
- 開發集中在 `cmd/`。
- 讓使用者雙擊 `.exe` 後可直接啟動服務並開啟首頁。
- 保留系統匣、單例啟動、首頁與後台快捷入口、結束時一併停止服務。

## Non-Goals

- 不做跨平台支援，這次只支援 Windows。
- 不保留以外部 `pocketbase.exe` 啟動的主流程。
- 不先處理安裝程式、簽章或自動更新。

## Current State

目前專案有兩條啟動路徑：

- `scripts/launch-pocketbase.vbs`
  用 `pwsh.exe` 無視窗方式呼叫 PowerShell 啟動器。
- `scripts/launch-pocketbase.ps1`
  負責檢查服務健康、啟動 `pocketbase.exe serve`、開啟首頁與後台、建立系統匣、限制單一執行個體，並在退出時終止對應的 PocketBase 行程。

目前 `cmd/main.go` 只有 PocketBase 範例程式，尚未承接上述啟動器責任。

## Proposed Architecture

### Entry Point

`cmd/main.go` 改為 Windows 啟動器主程式，負責：

- 建立單例鎖定
- 啟動內嵌 PocketBase
- 等待健康檢查成功
- 開啟首頁
- 建立系統匣
- 接收退出事件並關閉服務

### Internal Packages

在 `cmd/` 下建立最小必要結構：

- `cmd/internal/config`
  集中應用名稱、服務 URL、健康檢查 URL、首頁 URL、後台 URL、mutex 名稱與 timeout 設定。
- `cmd/internal/server`
  封裝 PocketBase 建立、背景啟動、健康檢查輪詢與優雅停止。
- `cmd/internal/launcher`
  封裝 Windows 啟動器功能：單例 mutex、隱藏 console、開瀏覽器、訊息框、系統匣與退出流程。

這樣保留單一執行檔，同時把 Windows 行為與 PocketBase 服務控制分開，避免 `main.go` 失控膨脹。

## Runtime Flow

1. 使用者雙擊產出的 Windows `.exe`。
2. 程式先嘗試取得全域 mutex。
3. 若已有同名執行個體：直接開啟首頁後結束。
4. 若無執行個體：建立 PocketBase app 並在背景啟動。
5. 輪詢 `http://127.0.0.1:8090/api/health`，直到成功或逾時。
6. 啟動成功後開啟 `http://localhost:8090/`。
7. 建立系統匣：
   - 開啟 Lynno
   - 開啟後台
   - 結束
8. 使用者按下結束時，程式停止 PocketBase 並關閉系統匣。

## PocketBase Integration

PocketBase 會以 `pocketbase.New()` 直接在程式內建立，不再 `Start-Process pocketbase.exe serve`。這讓後續功能擴充都能直接留在 Go 專案內，例如：

- route 註冊
- hook
- migration
- 靜態資源設定
- 自訂初始化邏輯

資料目錄與專案既有結構仍沿用目前工作目錄下的 `pb_data`、`pb_migrations`、`pb_public`，避免破壞既有資料。

## Windows Integration Details

### Single Instance

沿用既有 PowerShell 腳本概念，改成 Go 建立具名 mutex，避免重複啟動。重複啟動時不顯示錯誤，直接開首頁。

### Hide Console

以 Windows API 隱藏 console 視窗，保留雙擊 `.exe` 的桌面體驗。

### Tray Icon

系統匣需提供與原腳本相同能力：

- 雙擊開首頁
- 右鍵開首頁
- 右鍵開後台
- 右鍵結束並關閉 PocketBase

如果系統匣初始化失敗，服務仍可先維持啟動，並顯示錯誤訊息，不讓主功能完全失效。

### Error Reporting

Windows 桌面情境以訊息框為主：

- PocketBase 啟動失敗
- 健康檢查逾時
- URL 開啟失敗
- 系統匣初始化失敗

同時保留錯誤回傳與 log，方便開發階段從命令列執行時追查。

## Testing Strategy

### Automated

先測純邏輯與可抽離部分：

- 健康檢查輪詢
- URL 與設定組裝
- 啟動器流程中可純化的控制邏輯

Windows API 與系統匣互動本身不追求完整單元測試，避免測試過度耦合平台行為。

### Manual Verification

以 Windows 實機驗證為準：

1. `go build` 產出 `.exe`
2. 雙擊後服務成功啟動並開首頁
3. 重複雙擊不重複啟服務，只開首頁
4. 系統匣可開首頁與後台
5. 點擊結束後，PocketBase 確實停止

## Migration Plan

1. 先在 `cmd/` 建立新 Go 啟動器結構。
2. 將 `scripts/` 行為一項項搬進 Go。
3. 用編譯出的 `.exe` 完成手動驗證。
4. 確認新路徑穩定後，`scripts/` 改為過渡用途或移除。

## Risks

- Windows 系統匣套件若選擇不當，可能增加額外依賴或事件處理複雜度。
- 內嵌 PocketBase 後，停止流程要確認不會留下背景 goroutine 或佔用連接埠。
- 若原本使用者習慣直接跑 `pocketbase.exe`，切換到新 `.exe` 後需要明確對齊入口。

## Recommended Next Step

依此設計撰寫 implementation plan，先用 TDD 補齊可測邏輯，再逐步完成 Windows 啟動器整合與 `.exe` 驗證。
