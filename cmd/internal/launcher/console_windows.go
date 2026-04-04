package launcher

import "golang.org/x/sys/windows"

const swHide = 0

var (
	kernel32DLL       = windows.NewLazySystemDLL("kernel32.dll")
	getConsoleWndProc = kernel32DLL.NewProc("GetConsoleWindow")
	showWindowProc    = user32DLL.NewProc("ShowWindow")
)

func HideConsoleWindow() error {
	hwnd, _, _ := getConsoleWndProc.Call()
	if hwnd == 0 {
		return nil
	}

	_, _, _ = showWindowProc.Call(hwnd, uintptr(swHide))
	return nil
}
