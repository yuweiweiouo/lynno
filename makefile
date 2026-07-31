APP_DIR := frontend
POCKETBASE_BIN ?= ./pocketbase
POCKETBASE_ADDR ?= 127.0.0.1:8090
PUBLIC_DIR := pb_public
DIST_DIR := output
WINDOWS_EXE := lynno.exe
ARCHIVE := release.zip

.PHONY: \
	help \
	mac-dev mac-frontend-dev mac-pocketbase mac-frontend-build mac-clean mac-windows-build mac-windows-bundle mac-windows-package \
	posix-windows-bundle posix-windows-package \
	go-test test typecheck \
	windows-build windows-frontend-build windows-bundle windows-package \
	dev frontend-dev pocketbase-serve frontend-build build bundle package run mac-package

help:
	@printf '%s\n' \
		'Mac 開發：' \
		'  make mac-dev             同時啟動 Vite 與 PocketBase' \
		'  make mac-frontend-dev    僅啟動 Vite 開發伺服器' \
		'  make mac-pocketbase      僅啟動 PocketBase（127.0.0.1:8090）' \
		'  make mac-frontend-build  建置前端至 pb_public' \
		'  make mac-package         在 Mac 產生 Windows release.zip' \
		'' \
		'共用檢查：' \
		'  make go-test' \
		'  make typecheck' \
		'  make test' \
		'' \
		'Windows 發布：' \
		'  make windows-build       交叉編譯 Windows lynno.exe' \
		'  make windows-bundle      產生 output 發布目錄' \
		'  make windows-package     產生 Windows release.zip'

# Mac 開發時以 Vite 連線至 frontend/.env.development 指定的 PocketBase URL。
mac-dev:
	$(MAKE) -j 2 mac-frontend-dev mac-pocketbase

mac-frontend-dev:
	cd $(APP_DIR) && npm run dev

mac-pocketbase:
	$(POCKETBASE_BIN) serve --http=$(POCKETBASE_ADDR)

mac-frontend-build:
	rm -rf $(PUBLIC_DIR)
	cd $(APP_DIR) && npm run build

mac-clean:
	rm -rf $(PUBLIC_DIR)

# macOS/Linux 使用 POSIX 指令建立與 Windows 相同內容結構的發布 ZIP，不依賴 PowerShell。
mac-windows-build: windows-build

posix-windows-bundle: mac-frontend-build windows-build
	rm -rf $(DIST_DIR)
	mkdir -p $(DIST_DIR)
	cp $(WINDOWS_EXE) $(DIST_DIR)/$(WINDOWS_EXE)
	cp -R $(PUBLIC_DIR) $(DIST_DIR)/
	cp -R pb_migrations $(DIST_DIR)/

posix-windows-package: posix-windows-bundle
	rm -f $(ARCHIVE)
	cd $(DIST_DIR) && zip -r ../$(ARCHIVE) .

mac-windows-bundle: posix-windows-bundle
mac-windows-package: posix-windows-package

go-test:
	go test -C cmd ./...

test:
	cd $(APP_DIR) && npm run test -- --run

typecheck:
	cd $(APP_DIR) && npm run type:check

# Windows 桌面程式仍由 macOS/Linux 交叉編譯為 amd64 .exe。
windows-build:
	CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -C cmd -ldflags='-H=windowsgui' -o ../$(WINDOWS_EXE) .

windows-frontend-build:
	pwsh -NoProfile -Command "if (Test-Path '$(PUBLIC_DIR)') { Remove-Item -Recurse -Force '$(PUBLIC_DIR)' }"
	cd $(APP_DIR) && npm run build

windows-bundle: windows-frontend-build windows-build
	pwsh -NoProfile -Command "if (Test-Path '$(DIST_DIR)') { Remove-Item -Recurse -Force '$(DIST_DIR)' }; New-Item -ItemType Directory -Force -Path '$(DIST_DIR)' | Out-Null"
	pwsh -NoProfile -Command "Copy-Item -Force '$(WINDOWS_EXE)' '$(DIST_DIR)/$(WINDOWS_EXE)'"
	pwsh -NoProfile -Command "Copy-Item -Recurse -Force '$(PUBLIC_DIR)' '$(DIST_DIR)'"
	pwsh -NoProfile -Command "Copy-Item -Recurse -Force 'pb_migrations' '$(DIST_DIR)'"

windows-package: windows-bundle
	pwsh -NoProfile -Command "if (Test-Path '$(ARCHIVE)') { Remove-Item -Force '$(ARCHIVE)' }; Compress-Archive -Path '$(DIST_DIR)/*' -DestinationPath '$(ARCHIVE)'"

# 保留原有指令名稱，讓既有 CI 與 Windows 打包流程可繼續使用。
dev run: mac-dev
frontend-dev: mac-frontend-dev
pocketbase-serve: mac-pocketbase
frontend-build: mac-frontend-build
build: windows-build
bundle: windows-bundle
package: windows-package
mac-package: mac-windows-package
