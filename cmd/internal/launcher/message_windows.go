package launcher

import (
	"fmt"
	"unsafe"

	"golang.org/x/sys/windows"
)

const (
	mbOK        = 0x00000000
	mbIconError = 0x00000010
)

var (
	user32DLL      = windows.NewLazySystemDLL("user32.dll")
	messageBoxProc = user32DLL.NewProc("MessageBoxW")
)

func ShowError(title string, message string) error {
	titlePtr, err := windows.UTF16PtrFromString(title)
	if err != nil {
		return fmt.Errorf("encode error title: %w", err)
	}

	messagePtr, err := windows.UTF16PtrFromString(message)
	if err != nil {
		return fmt.Errorf("encode error message: %w", err)
	}

	result, _, callErr := messageBoxProc.Call(
		0,
		uintptr(unsafe.Pointer(messagePtr)),
		uintptr(unsafe.Pointer(titlePtr)),
		uintptr(mbOK|mbIconError),
	)
	if result == 0 {
		if callErr != windows.Errno(0) {
			return fmt.Errorf("show message box: %w", callErr)
		}
		return fmt.Errorf("show message box: unknown error")
	}

	return nil
}
