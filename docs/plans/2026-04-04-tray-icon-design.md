# Tray Icon Design

## Summary

為目前的 Windows tray 補上一個內嵌圖示，避免右下角通知區出現空白圖示。圖示採用黑底白字 `L` 的極簡設計，直接內嵌在 Go 程式內，不新增外部圖片檔依賴。

## Goals

- 讓 `lynno.exe` 啟動後的 tray icon 有明確可見圖案。
- 不引入外部圖檔或額外部署資產。
- 維持目前 launcher、tray、build 流程不變。

## Non-Goals

- 不做完整品牌識別系統。
- 不處理多主題動態切換圖示。
- 不改 tray 選單行為或 server 啟動流程。

## Proposed Approach

在 `cmd/internal/launcher` 新增一個專門提供 icon bytes 的 Go 檔案，內容是固定的黑底白字 `L` icon。`RunTray()` 初始化時呼叫 `systray.SetIcon(...)` 套用圖示。

這樣有幾個好處：

- 不需要在 repo root 或 output 目錄多放 `.ico` / `.png`
- 不影響 `make package` 的資產複製流程
- 變更範圍只集中在 tray 顯示層

## Testing

- 單元測試：驗證 tray runtime 會收到非空 icon bytes
- 建置驗證：重新 `make build`
- 手動驗證：雙擊 `lynno.exe` 後，右下角 tray 顯示黑底白字 `L`

## Recommended Next Step

撰寫 implementation plan，直接在 `cmd/internal/launcher` 內補 icon bytes 與 `SetIcon` 接線，之後重新 build 驗證。
