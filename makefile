APP_DIR=lynno

.PHONY: build test typecheck package

build:
	cd $(APP_DIR) && npm run build

test:
	cd $(APP_DIR) && npm run test -- --run

typecheck:
	cd $(APP_DIR) && npm run type:check

package: build
	mkdir -p output
	cp -r pb_public output/
	cp -r pb_data output/
	cp -r scripts output/
	cp pocketbase.exe output/
	if [ -f 啟動.cmd ]; then cp 啟動.cmd output/; fi
	zip -r release.zip output/
