APP_DIR=frontend

.PHONY: build frontend-build test typecheck run bundle package

build:
	CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -C cmd -ldflags='-H=windowsgui' -o ../lynno.exe .

frontend-build:
	pwsh -NoProfile -Command "if (Test-Path 'pb_public') { Remove-Item -Recurse -Force 'pb_public' }"
	cd $(APP_DIR) && npm run build

test:
	cd $(APP_DIR) && npm run test -- --run

typecheck:
	cd $(APP_DIR) && npm run type:check

run: frontend-build
	go run -C cmd .

bundle: frontend-build build
	pwsh -NoProfile -Command "if (Test-Path 'output') { Remove-Item -Recurse -Force 'output' }; New-Item -ItemType Directory -Force -Path 'output' | Out-Null"
	pwsh -NoProfile -Command "if (-not (Test-Path 'lynno.exe')) { throw 'lynno.exe not found after build' }; Copy-Item -Force 'lynno.exe' 'output/lynno.exe'"
	pwsh -NoProfile -Command "if (-not (Test-Path 'pb_public')) { throw 'pb_public not found after frontend build' }; Copy-Item -Recurse -Force 'pb_public' 'output'"
	pwsh -NoProfile -Command "if (-not (Test-Path 'pb_migrations')) { throw 'pb_migrations not found for release package' }; Copy-Item -Recurse -Force 'pb_migrations' 'output'"

package: bundle
	pwsh -NoProfile -Command "if (Test-Path 'release.zip') { Remove-Item -Force 'release.zip' }; Compress-Archive -Path 'output/*' -DestinationPath 'release.zip'"
