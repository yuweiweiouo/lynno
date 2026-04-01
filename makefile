build:
	cd invoice-web && npm run build
	mkdir -p dist
	cp -r pb_public dist/
	cp -r pb_data dist/
	cp entry.url dist/
	cp *.bat dist/
	cp pocketbase.exe dist/
	zip -r output.zip dist/