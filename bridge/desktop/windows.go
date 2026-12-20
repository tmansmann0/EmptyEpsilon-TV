package main

import (
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"syscall"
	"unsafe"
)

const (
	wmClose        = 0x0010
	wmDestroy      = 0x0002
	wmEndSession   = 0x0016
	wmCommand      = 0x0111
	wmSetFont      = 0x0030
	wmChildExited  = 0x8001
	stopID         = 101
	folderID       = 102
	wsChildVisible = 0x50000000
)

var (
	user32 = syscall.NewLazyDLL("user32.dll")
	kernel = syscall.NewLazyDLL("kernel32.dll")
	gdi    = syscall.NewLazyDLL("gdi32.dll")
	shell  = syscall.NewLazyDLL("shell32.dll")

	createWindow    = user32.NewProc("CreateWindowExW")
	registerClass   = user32.NewProc("RegisterClassExW")
	defaultProc     = user32.NewProc("DefWindowProcW")
	showWindow      = user32.NewProc("ShowWindow")
	getMessage      = user32.NewProc("GetMessageW")
	translate       = user32.NewProc("TranslateMessage")
	dispatch        = user32.NewProc("DispatchMessageW")
	isDialogMessage = user32.NewProc("IsDialogMessageW")
	postMessage     = user32.NewProc("PostMessageW")
	postQuitMessage = user32.NewProc("PostQuitMessage")
	destroyWindow   = user32.NewProc("DestroyWindow")
	messageBox      = user32.NewProc("MessageBoxW")
	setWindowText   = user32.NewProc("SetWindowTextW")
	enableWindow    = user32.NewProc("EnableWindow")
	sendMessage     = user32.NewProc("SendMessageW")
	loadCursor      = user32.NewProc("LoadCursorW")
	loadImage       = user32.NewProc("LoadImageW")
	getModuleHandle = kernel.NewProc("GetModuleHandleW")
	getStockObject  = gdi.NewProc("GetStockObject")
	shellExecute    = shell.NewProc("ShellExecuteW")

	dataDir      string
	statusLabel  uintptr
	stopButton   uintptr
	control      io.WriteCloser
	childRunning bool
	stopping     bool
)

type windowClass struct {
	Size, Style                   uint32
	WndProc                       uintptr
	ClassExtra, WindowExtra       int32
	Instance, Icon, Cursor, Brush uintptr
	Menu, Name                    *uint16
	SmallIcon                     uintptr
}

type point struct{ X, Y int32 }

type message struct {
	Window         uintptr
	Message        uint32
	WParam, LParam uintptr
	Time           uint32
	Point          point
	Private        uint32
}

func wide(s string) *uint16 {
	p, err := syscall.UTF16PtrFromString(s)
	if err != nil {
		panic(err)
	}
	return p
}

func alert(owner uintptr, text string) {
	messageBox.Call(owner, uintptr(unsafe.Pointer(wide(text))), uintptr(unsafe.Pointer(wide("EmptyEpsilon TV"))), 0x30)
}

func requestStop() {
	if stopping || !childRunning {
		return
	}
	stopping = true
	setWindowText.Call(statusLabel, uintptr(unsafe.Pointer(wide("Stopping the bridge and saving your session…"))))
	enableWindow.Call(stopButton, 0)
	// EOF on the pipe lets the bundled host finish its own graceful shutdown.
	control.Close()
}

func windowProc(hwnd uintptr, msg uint32, wparam, lparam uintptr) uintptr {
	switch msg {
	case wmCommand:
		switch wparam & 0xffff {
		case stopID:
			requestStop()
		case folderID:
			result, _, _ := shellExecute.Call(hwnd, uintptr(unsafe.Pointer(wide("open"))), uintptr(unsafe.Pointer(wide(dataDir))), 0, 0, 1)
			if result <= 32 {
				alert(hwnd, "Open this folder in File Explorer:\n"+dataDir)
			}
		}
		return 0
	case wmClose:
		if childRunning {
			requestStop()
		} else {
			destroyWindow.Call(hwnd)
		}
		return 0
	case wmEndSession:
		if wparam != 0 {
			requestStop()
		}
		return 0
	case wmChildExited:
		childRunning = false
		if wparam != 0 {
			alert(hwnd, "The bridge exited with an error. Check launcher.log inside\n"+dataDir)
		}
		destroyWindow.Call(hwnd)
		return 0
	case wmDestroy:
		requestStop()
		postQuitMessage.Call(0)
		return 0
	}
	result, _, _ := defaultProc.Call(hwnd, uintptr(msg), wparam, lparam)
	return result
}

func controlWindow(parent uintptr, class, label string, style, x, y, w, h, id, instance uintptr) uintptr {
	hwnd, _, _ := createWindow.Call(0, uintptr(unsafe.Pointer(wide(class))), uintptr(unsafe.Pointer(wide(label))), style|wsChildVisible, x, y, w, h, parent, id, instance, 0)
	font, _, _ := getStockObject.Call(17) // DEFAULT_GUI_FONT
	sendMessage.Call(hwnd, wmSetFont, font, 1)
	return hwnd
}

func userDataDirectory() (string, error) {
	if path := os.Getenv("EMPTYEPSILON_TV_DATA_DIR"); path != "" {
		if !filepath.IsAbs(path) {
			return "", fmt.Errorf("EMPTYEPSILON_TV_DATA_DIR must be an absolute path")
		}
		return path, nil
	}
	path := os.Getenv("LOCALAPPDATA")
	if path == "" {
		home, err := os.UserHomeDir()
		if err != nil {
			return "", err
		}
		path = filepath.Join(home, "AppData", "Local")
	}
	return filepath.Join(path, "EmptyEpsilon TV"), nil
}

func main() {
	runtime.LockOSThread()
	var err error
	dataDir, err = userDataDirectory()
	if err != nil {
		alert(0, err.Error())
		return
	}
	if err = os.MkdirAll(dataDir, 0700); err != nil {
		alert(0, "Cannot open the game data folder.\n"+err.Error())
		return
	}
	lockPath, _ := syscall.UTF16PtrFromString(filepath.Join(dataDir, ".launcher.lock"))
	// An exclusive open is released by Windows when this launcher exits.
	lock, _ := syscall.CreateFile(lockPath, syscall.GENERIC_READ|syscall.GENERIC_WRITE, 0, nil, syscall.OPEN_ALWAYS, syscall.FILE_ATTRIBUTE_NORMAL, 0)
	if lock == syscall.InvalidHandle {
		alert(0, "Another EmptyEpsilon TV host may be running, or its data folder is unavailable. Close the other host and try again.")
		return
	}
	defer syscall.CloseHandle(lock)

	path, err := os.Executable()
	if err != nil {
		alert(0, "Cannot locate the game.\n"+err.Error())
		return
	}
	root := filepath.Dir(path)
	app := filepath.Join(root, "app")
	instance, _, _ := getModuleHandle.Call(0)
	cursor, _, _ := loadCursor.Call(0, 32512) // IDC_ARROW
	icon, _, _ := loadImage.Call(0, uintptr(unsafe.Pointer(wide(filepath.Join(app, "icon.ico")))), 1, 32, 32, 0x10)
	className, _ := syscall.UTF16PtrFromString("EmptyEpsilonTVLauncher")
	class := windowClass{
		Size:     uint32(unsafe.Sizeof(windowClass{})),
		WndProc:  syscall.NewCallback(windowProc),
		Instance: instance, Cursor: cursor, Icon: icon, SmallIcon: icon,
		Brush: 16, Name: className, // COLOR_BTNFACE + 1
	}
	if atom, _, _ := registerClass.Call(uintptr(unsafe.Pointer(&class))); atom == 0 {
		alert(0, "Unable to initialize the host window.")
		return
	}
	hwnd, _, _ := createWindow.Call(0, uintptr(unsafe.Pointer(className)), uintptr(unsafe.Pointer(wide("EmptyEpsilon TV"))), 0x00ca0000, 0x80000000, 0x80000000, 465, 208, 0, 0, instance, 0)
	if hwnd == 0 {
		alert(0, "Unable to open the host window.")
		return
	}
	controlWindow(hwnd, "STATIC", "Bridge host", 0, 20, 14, 400, 24, 0, instance)
	statusLabel = controlWindow(hwnd, "STATIC", "Your TV opens in your browser. Keep this host running during play. Select Stop Host when your crew is done.", 0, 20, 43, 400, 62, 0, instance)
	controlWindow(hwnd, "BUTTON", "Open Data Folder", 0x00010000, 20, 114, 150, 32, folderID, instance)
	stopButton = controlWindow(hwnd, "BUTTON", "Stop Host", 0x00010000, 311, 114, 110, 32, stopID, instance)
	showWindow.Call(hwnd, 1)

	cmd := exec.Command(filepath.Join(root, "runtime", "node.exe"), filepath.Join(app, "launch.mjs"), "--managed")
	cmd.Dir = app
	cmd.Env = append(os.Environ(), "EMPTYEPSILON_TV_DATA_DIR="+dataDir)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000} // CREATE_NO_WINDOW
	control, err = cmd.StdinPipe()
	if err == nil {
		err = cmd.Start()
	}
	if err != nil {
		alert(hwnd, "Unable to launch the bundled bridge runtime.\n"+err.Error())
		return
	}
	childRunning = true
	defer control.Close()
	go func() {
		var failed uintptr
		if cmd.Wait() != nil {
			failed = 1
		}
		postMessage.Call(hwnd, wmChildExited, failed, 0)
	}()

	var msg message
	for {
		result, _, _ := getMessage.Call(uintptr(unsafe.Pointer(&msg)), 0, 0, 0)
		if int32(result) <= 0 {
			break
		}
		if handled, _, _ := isDialogMessage.Call(hwnd, uintptr(unsafe.Pointer(&msg))); handled == 0 {
			translate.Call(uintptr(unsafe.Pointer(&msg)))
			dispatch.Call(uintptr(unsafe.Pointer(&msg)))
		}
	}
}
