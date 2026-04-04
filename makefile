APP_DIR=lynno

.PHONY: build frontend-build test typecheck package

build:
	pwsh -NoProfile -Command "$$ErrorActionPreference='Stop'; $$env:CGO_ENABLED='0'; $$env:GOOS='windows'; $$env:GOARCH='amd64'; go build -C cmd -ldflags='-H=windowsgui' -o ../lynno.exe ."

frontend-build:
	pwsh -NoProfile -Command "if (Test-Path 'pb_public') { Remove-Item -Recurse -Force 'pb_public' }"
	cd $(APP_DIR) && npm run build

test:
	cd $(APP_DIR) && npm run test -- --run

typecheck:
	cd $(APP_DIR) && npm run type:check

package: frontend-build build
	pwsh -NoProfile -Command "if (Test-Path 'output') { Remove-Item -Recurse -Force 'output' }; New-Item -ItemType Directory -Force -Path 'output' | Out-Null"
	pwsh -NoProfile -Command "Copy-Item -Force 'lynno.exe' 'output/lynno.exe'"
	pwsh -NoProfile -Command "Copy-Item -Recurse -Force 'pb_public' 'output'"
	pwsh -NoProfile -Command "Copy-Item -Recurse -Force 'pb_data' 'output'"
	pwsh -NoProfile -Command "Get-ChildItem -File -Filter '*.cmd' | Copy-Item -Force -Destination 'output'"
	pwsh -NoProfile -Command "if (Test-Path 'release.zip') { Remove-Item -Force 'release.zip' }; Compress-Archive -Path 'output/*' -DestinationPath 'release.zip'"
