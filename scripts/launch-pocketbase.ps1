param(
    [switch]$NoTray
)

Set-StrictMode -Version Latest

$script:ProjectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$script:AppName = 'Lynno'
$script:HealthUrl = 'http://127.0.0.1:8090/api/health'
$script:AdminUrl = 'http://localhost:8090/'
$script:BackofficeUrl = 'http://localhost:8090/_/'

function Get-PocketBasePaths {
    param(
        [string]$BaseDirectory = $script:ProjectRoot
    )

    [pscustomobject]@{
        BaseDirectory  = $BaseDirectory
        ExecutablePath = Join-Path $BaseDirectory 'pocketbase.exe'
        HealthUrl      = $script:HealthUrl
        AdminUrl       = $script:AdminUrl
    }
}

function Test-PocketBaseServer {
    param(
        [string]$HealthUrl = $script:HealthUrl,
        [int]$TimeoutSeconds = 2
    )

    try {
        $null = Invoke-WebRequest -Uri $HealthUrl -TimeoutSec $TimeoutSeconds
        return $true
    } catch {
        return $false
    }
}

function Start-PocketBaseServer {
    param(
        [string]$BaseDirectory = $script:ProjectRoot,
        [string]$ExecutablePath
    )

    if (-not $ExecutablePath) {
        $ExecutablePath = (Get-PocketBasePaths -BaseDirectory $BaseDirectory).ExecutablePath
    }

    if (-not (Test-Path $ExecutablePath)) {
        throw "Cannot find pocketbase.exe at $ExecutablePath"
    }

    Start-Process -FilePath $ExecutablePath -ArgumentList 'serve' -WorkingDirectory $BaseDirectory -WindowStyle Hidden -PassThru
}

function Wait-PocketBaseServer {
    param(
        [string]$HealthUrl = $script:HealthUrl,
        [int]$TimeoutSeconds = 15,
        [int]$IntervalMilliseconds = 250
    )

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)

    while ((Get-Date) -lt $deadline) {
        if (Test-PocketBaseServer -HealthUrl $HealthUrl) {
            return $true
        }

        Start-Sleep -Milliseconds $IntervalMilliseconds
    }

    return (Test-PocketBaseServer -HealthUrl $HealthUrl)
}

function Open-PocketBaseAdmin {
    param(
        [string]$AdminUrl = $script:AdminUrl
    )

    Start-Process -FilePath $AdminUrl | Out-Null
}

function Open-PocketBaseBackoffice {
    param(
        [string]$BackofficeUrl = $script:BackofficeUrl
    )

    Start-Process -FilePath $BackofficeUrl | Out-Null
}

function Stop-LynnoServer {
    param(
        [string]$ExecutablePath = (Get-PocketBasePaths).ExecutablePath
    )

    $targetPath = [System.IO.Path]::GetFullPath($ExecutablePath)
    $stoppedCount = 0

    foreach ($process in @(Get-Process pocketbase -ErrorAction SilentlyContinue)) {
        $processPath = $null

        try {
            $processPath = $process.Path
        } catch {
            continue
        }

        if (-not $processPath) {
            continue
        }

        if ([string]::Equals([System.IO.Path]::GetFullPath($processPath), $targetPath, [System.StringComparison]::OrdinalIgnoreCase)) {
            Stop-Process -Id $process.Id -Force
            $stoppedCount += 1
        }
    }

    return $stoppedCount
}

function Ensure-PocketBaseServer {
    param(
        [switch]$OpenAdmin,
        [string]$BaseDirectory = $script:ProjectRoot,
        [string]$ExecutablePath,
        [int]$TimeoutSeconds = 15
    )

    if (Test-PocketBaseServer) {
        if ($OpenAdmin) {
            Open-PocketBaseAdmin
        }

        return $true
    }

    $process = Start-PocketBaseServer -BaseDirectory $BaseDirectory -ExecutablePath $ExecutablePath

    if (-not (Wait-PocketBaseServer -TimeoutSeconds $TimeoutSeconds)) {
        throw "PocketBase did not become available on $script:HealthUrl within $TimeoutSeconds seconds."
    }

    if ($OpenAdmin) {
        Open-PocketBaseAdmin
    }

    return $process
}

function Show-ErrorMessage {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Message,
        [string]$Title = $script:AppName
    )

    try {
        Add-Type -AssemblyName System.Windows.Forms
        $null = [System.Windows.Forms.MessageBox]::Show(
            $Message,
            $Title,
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Error
        )
    } catch {
        Write-Error $Message
    }
}

function Enter-LauncherSingleInstance {
    param(
        [string]$Name = 'Local\LynnoLauncher8090'
    )

    $createdNew = $false
    $mutex = New-Object System.Threading.Mutex($true, $Name, [ref]$createdNew)

    if (-not $createdNew) {
        $mutex.Dispose()
        return $null
    }

    return $mutex
}

function Exit-LauncherSingleInstance {
    param(
        $Mutex
    )

    if (-not $Mutex) {
        return
    }

    try {
        $Mutex.ReleaseMutex() | Out-Null
    } catch {
        # Ignore if the mutex is already released or not owned here.
    }

    $Mutex.Dispose()
}

function Hide-LauncherConsole {
    if ($env:OS -ne 'Windows_NT') {
        return
    }

    Add-Type @"
using System;
using System.Runtime.InteropServices;

public static class PocketBaseLauncherNative {
    [DllImport("kernel32.dll")]
    public static extern IntPtr GetConsoleWindow();

    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@

    $consoleHandle = [PocketBaseLauncherNative]::GetConsoleWindow()
    if ($consoleHandle -ne [IntPtr]::Zero) {
        $null = [PocketBaseLauncherNative]::ShowWindow($consoleHandle, 0)
    }
}

function New-PocketBaseTrayIcon {
    param(
        [string]$BaseDirectory = $script:ProjectRoot,
        [string]$AdminUrl = $script:AdminUrl,
        [string]$BackofficeUrl = $script:BackofficeUrl,
        [string]$ExecutablePath = (Get-PocketBasePaths -BaseDirectory $BaseDirectory).ExecutablePath
    )

    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing

    $appContext = New-Object System.Windows.Forms.ApplicationContext
    $menu = New-Object System.Windows.Forms.ContextMenuStrip
    $notifyIcon = New-Object System.Windows.Forms.NotifyIcon

    $openItem = $menu.Items.Add('開啟 Lynno')
    $openBackofficeItem = $menu.Items.Add('開啟後台')
    $exitItem = $menu.Items.Add('結束')

    $notifyIcon.Text = $script:AppName
    $notifyIcon.Icon = [System.Drawing.SystemIcons]::Application
    $notifyIcon.ContextMenuStrip = $menu
    $notifyIcon.Visible = $true

    $openAdminCommand = ${function:Open-PocketBaseAdmin}
    $openBackofficeCommand = ${function:Open-PocketBaseBackoffice}
    $stopServerCommand = ${function:Stop-LynnoServer}
    $showErrorCommand = ${function:Show-ErrorMessage}

    $openAction = {
        try {
            & $openAdminCommand -AdminUrl $AdminUrl
        } catch {
            & $showErrorCommand -Message $_.Exception.Message
        }
    }.GetNewClosure()

    $openBackofficeAction = {
        try {
            & $openBackofficeCommand -BackofficeUrl $BackofficeUrl
        } catch {
            & $showErrorCommand -Message $_.Exception.Message
        }
    }.GetNewClosure()

    $exitAction = {
        try {
            & $stopServerCommand -ExecutablePath $ExecutablePath | Out-Null
        } catch {
            & $showErrorCommand -Message $_.Exception.Message
        }

        $notifyIcon.Visible = $false
        $notifyIcon.Dispose()
        $menu.Dispose()
        $appContext.ExitThread()
    }.GetNewClosure()

    $openItem.add_Click($openAction)
    $openBackofficeItem.add_Click($openBackofficeAction)
    $exitItem.add_Click($exitAction)
    $notifyIcon.add_DoubleClick($openAction)

    $notifyIcon.BalloonTipTitle = $script:AppName
    $notifyIcon.BalloonTipText = 'Lynno 已就緒，雙擊即可開啟首頁。'
    $notifyIcon.ShowBalloonTip(3000)

    [pscustomobject]@{
        ApplicationContext = $appContext
        NotifyIcon         = $notifyIcon
        Menu               = $menu
    }
}

function Start-Launcher {
    param(
        [switch]$NoTray
    )

    $mutex = Enter-LauncherSingleInstance

    if (-not $mutex) {
        Open-PocketBaseAdmin
        return
    }

    try {
        $null = Ensure-PocketBaseServer -OpenAdmin

        if ($NoTray) {
            return
        }

        Add-Type -AssemblyName System.Windows.Forms
        [System.Windows.Forms.Application]::EnableVisualStyles()

        Hide-LauncherConsole
        $tray = New-PocketBaseTrayIcon
        [System.Windows.Forms.Application]::Run($tray.ApplicationContext)
    } finally {
        Exit-LauncherSingleInstance -Mutex $mutex
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    try {
        Start-Launcher -NoTray:$NoTray
    } catch {
        Show-ErrorMessage -Message $_.Exception.Message
        exit 1
    }
}
