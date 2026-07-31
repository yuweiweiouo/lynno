package updater

import (
	"archive/zip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"strings"
)

const completeFile = ".complete"

type Manifest struct {
	Version string `json:"version"`
	Archive string `json:"archive"`
	SHA256  string `json:"sha256"`
}

type Result struct {
	Version    string
	Directory  string
	Downloaded bool
}

type Updater struct {
	client       *http.Client
	manifestURL  string
	downloadPath string
}

func New(client *http.Client, manifestURL string, downloadPath string) *Updater {
	if client == nil {
		client = http.DefaultClient
	}

	return &Updater{
		client:       client,
		manifestURL:  manifestURL,
		downloadPath: downloadPath,
	}
}

func (u *Updater) DownloadAndExtract(ctx context.Context) (Result, error) {
	manifest, archiveURL, err := u.fetchManifest(ctx)
	if err != nil {
		return Result{}, err
	}

	targetDir := filepath.Join(u.downloadPath, manifest.Version)
	if isComplete(targetDir) {
		return Result{Version: manifest.Version, Directory: targetDir}, nil
	}

	if err := os.MkdirAll(u.downloadPath, 0o755); err != nil {
		return Result{}, fmt.Errorf("create update directory: %w", err)
	}

	archivePath, err := u.downloadArchive(ctx, archiveURL, manifest.SHA256)
	if err != nil {
		return Result{}, err
	}
	defer os.Remove(archivePath)

	stagingDir, err := os.MkdirTemp(u.downloadPath, ".update-")
	if err != nil {
		return Result{}, fmt.Errorf("create update staging directory: %w", err)
	}
	defer os.RemoveAll(stagingDir)

	if err := extractArchive(archivePath, stagingDir); err != nil {
		return Result{}, err
	}

	if err := os.WriteFile(filepath.Join(stagingDir, completeFile), []byte(manifest.Version), 0o644); err != nil {
		return Result{}, fmt.Errorf("mark update complete: %w", err)
	}

	if err := os.RemoveAll(targetDir); err != nil {
		return Result{}, fmt.Errorf("remove incomplete update: %w", err)
	}

	if err := os.Rename(stagingDir, targetDir); err != nil {
		return Result{}, fmt.Errorf("store update: %w", err)
	}

	return Result{Version: manifest.Version, Directory: targetDir, Downloaded: true}, nil
}

func (u *Updater) fetchManifest(ctx context.Context) (Manifest, *url.URL, error) {
	manifestURL, err := url.Parse(u.manifestURL)
	if err != nil || !manifestURL.IsAbs() || manifestURL.Scheme != "https" {
		return Manifest{}, nil, errors.New("update manifest URL must use HTTPS")
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, manifestURL.String(), nil)
	if err != nil {
		return Manifest{}, nil, fmt.Errorf("create manifest request: %w", err)
	}

	response, err := u.client.Do(req)
	if err != nil {
		return Manifest{}, nil, fmt.Errorf("download update manifest: %w", err)
	}
	defer response.Body.Close()

	if response.StatusCode < http.StatusOK || response.StatusCode >= http.StatusMultipleChoices {
		return Manifest{}, nil, fmt.Errorf("download update manifest: status %d", response.StatusCode)
	}

	var manifest Manifest
	if err := json.NewDecoder(response.Body).Decode(&manifest); err != nil {
		return Manifest{}, nil, fmt.Errorf("decode update manifest: %w", err)
	}

	if err := validateManifest(manifest); err != nil {
		return Manifest{}, nil, err
	}

	archiveURL, err := manifestURL.Parse(manifest.Archive)
	if err != nil || archiveURL.Scheme != "https" {
		return Manifest{}, nil, errors.New("update archive URL must use HTTPS")
	}

	return manifest, archiveURL, nil
}

func validateManifest(manifest Manifest) error {
	if manifest.Version == "" || manifest.Version != filepath.Base(manifest.Version) || manifest.Version == "." {
		return errors.New("update manifest has invalid version")
	}

	if manifest.Archive == "" {
		return errors.New("update manifest has no archive")
	}

	if len(manifest.SHA256) != sha256.Size*2 {
		return errors.New("update manifest has invalid SHA-256")
	}

	if _, err := hex.DecodeString(manifest.SHA256); err != nil {
		return errors.New("update manifest has invalid SHA-256")
	}

	return nil
}

func (u *Updater) downloadArchive(ctx context.Context, archiveURL *url.URL, expectedSHA256 string) (string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, archiveURL.String(), nil)
	if err != nil {
		return "", fmt.Errorf("create update archive request: %w", err)
	}

	response, err := u.client.Do(req)
	if err != nil {
		return "", fmt.Errorf("download update archive: %w", err)
	}
	defer response.Body.Close()

	if response.StatusCode < http.StatusOK || response.StatusCode >= http.StatusMultipleChoices {
		return "", fmt.Errorf("download update archive: status %d", response.StatusCode)
	}

	archive, err := os.CreateTemp(u.downloadPath, ".archive-*.zip")
	if err != nil {
		return "", fmt.Errorf("create update archive: %w", err)
	}

	archivePath := archive.Name()
	defer func() {
		if archive != nil {
			archive.Close()
			os.Remove(archivePath)
		}
	}()

	hash := sha256.New()
	if _, err := io.Copy(io.MultiWriter(archive, hash), response.Body); err != nil {
		return "", fmt.Errorf("save update archive: %w", err)
	}

	if err := archive.Close(); err != nil {
		return "", fmt.Errorf("close update archive: %w", err)
	}
	archive = nil

	if !strings.EqualFold(hex.EncodeToString(hash.Sum(nil)), expectedSHA256) {
		return "", errors.New("update archive SHA-256 mismatch")
	}

	return archivePath, nil
}

func extractArchive(archivePath string, destination string) error {
	archive, err := zip.OpenReader(archivePath)
	if err != nil {
		return fmt.Errorf("open update archive: %w", err)
	}
	defer archive.Close()

	for _, file := range archive.File {
		name, err := safeArchivePath(file.Name)
		if err != nil {
			return err
		}
		if name == "" {
			if file.FileInfo().IsDir() {
				continue
			}
			return fmt.Errorf("update archive has empty path: %s", file.Name)
		}

		if file.Mode()&os.ModeSymlink != 0 {
			return fmt.Errorf("update archive contains symlink: %s", file.Name)
		}

		target := filepath.Join(destination, filepath.FromSlash(name))
		if file.FileInfo().IsDir() {
			if err := os.MkdirAll(target, 0o755); err != nil {
				return fmt.Errorf("create update directory: %w", err)
			}
			continue
		}

		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return fmt.Errorf("create update parent directory: %w", err)
		}

		input, err := file.Open()
		if err != nil {
			return fmt.Errorf("open update file: %w", err)
		}

		output, err := os.OpenFile(target, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, file.Mode().Perm())
		if err != nil {
			input.Close()
			return fmt.Errorf("create update file: %w", err)
		}

		_, copyErr := io.Copy(output, input)
		closeErr := errors.Join(input.Close(), output.Close())
		if copyErr != nil {
			return fmt.Errorf("extract update file: %w", copyErr)
		}
		if closeErr != nil {
			return fmt.Errorf("close update file: %w", closeErr)
		}
	}

	return nil
}

func safeArchivePath(name string) (string, error) {
	cleaned := path.Clean(strings.ReplaceAll(name, "\\", "/"))
	if cleaned == "." {
		return "", nil
	}
	if strings.HasPrefix(cleaned, "../") || cleaned == ".." || strings.HasPrefix(cleaned, "/") {
		return "", fmt.Errorf("update archive has unsafe path: %s", name)
	}

	return cleaned, nil
}

func isComplete(directory string) bool {
	info, err := os.Stat(filepath.Join(directory, completeFile))
	return err == nil && !info.IsDir()
}
