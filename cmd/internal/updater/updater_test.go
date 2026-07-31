package updater

import (
	"archive/zip"
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestDownloadAndExtract(t *testing.T) {
	archive := buildArchive(t, map[string]string{
		"lynno.exe":            "windows executable",
		"pb_public/index.html": "<main>Lynno</main>",
	})
	checksum := sha256.Sum256(archive)
	downloads := 0

	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/latest.json":
			fmt.Fprintf(w, `{"version":"1.0.4","archive":"release.zip","sha256":"%s"}`, hex.EncodeToString(checksum[:]))
		case "/release.zip":
			downloads++
			w.Write(archive)
		default:
			http.NotFound(w, r)
		}
	}))
	defer server.Close()

	updater := New(server.Client(), server.URL+"/latest.json", filepath.Join(t.TempDir(), "updates"))
	result, err := updater.DownloadAndExtract(context.Background())
	if err != nil {
		t.Fatalf("DownloadAndExtract() error = %v", err)
	}

	if !result.Downloaded || result.Version != "1.0.4" {
		t.Fatalf("result = %+v", result)
	}

	content, err := os.ReadFile(filepath.Join(result.Directory, "pb_public", "index.html"))
	if err != nil {
		t.Fatalf("ReadFile() error = %v", err)
	}
	if string(content) != "<main>Lynno</main>" {
		t.Fatalf("content = %q", content)
	}

	result, err = updater.DownloadAndExtract(context.Background())
	if err != nil {
		t.Fatalf("second DownloadAndExtract() error = %v", err)
	}
	if result.Downloaded || downloads != 1 {
		t.Fatalf("second result = %+v, downloads = %d", result, downloads)
	}
}

func TestDownloadAndExtractRejectsInvalidArchive(t *testing.T) {
	archive := buildArchive(t, map[string]string{"../outside.txt": "unsafe"})
	checksum := sha256.Sum256(archive)

	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/latest.json":
			fmt.Fprintf(w, `{"version":"1.0.4","archive":"release.zip","sha256":"%s"}`, hex.EncodeToString(checksum[:]))
		case "/release.zip":
			w.Write(archive)
		default:
			http.NotFound(w, r)
		}
	}))
	defer server.Close()

	downloadPath := filepath.Join(t.TempDir(), "updates")
	_, err := New(server.Client(), server.URL+"/latest.json", downloadPath).DownloadAndExtract(context.Background())
	if err == nil {
		t.Fatal("DownloadAndExtract() error = nil, want unsafe archive path")
	}

	if _, statErr := os.Stat(filepath.Join(downloadPath, "1.0.4")); !os.IsNotExist(statErr) {
		t.Fatalf("update directory should not exist, stat error = %v", statErr)
	}
}

func buildArchive(t *testing.T, files map[string]string) []byte {
	t.Helper()

	var buffer bytes.Buffer
	writer := zip.NewWriter(&buffer)
	for name, content := range files {
		file, err := writer.Create(name)
		if err != nil {
			t.Fatalf("Create(%q) error = %v", name, err)
		}
		if _, err := file.Write([]byte(content)); err != nil {
			t.Fatalf("Write(%q) error = %v", name, err)
		}
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("Close() error = %v", err)
	}

	return buffer.Bytes()
}
