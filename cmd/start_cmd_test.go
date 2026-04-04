package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestStartCmdTargetsBuiltLauncher(t *testing.T) {
	root := filepath.Clean("..")
	content, err := os.ReadFile(filepath.Join(root, "啟動.cmd"))
	if err != nil {
		t.Fatalf("ReadFile() error = %v", err)
	}

	if !strings.Contains(string(content), "lynno.exe") {
		t.Fatalf("啟動.cmd does not point to lynno.exe")
	}
}
