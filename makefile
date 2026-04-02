build:
	cd invoice-web && npm run build
	mkdir -p output
	cp -r pb_public output/
	cp -r pb_data output/
	cp entry.url output/
	cp *.bat output/
	cp pocketbase.exe output/
	zip -r output.zip output/