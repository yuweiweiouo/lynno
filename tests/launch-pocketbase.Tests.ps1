$scriptPath = Join-Path $PSScriptRoot '..\scripts\launch-pocketbase.ps1'

if (-not (Test-Path $scriptPath)) {
    throw "Missing launcher script at $scriptPath"
}

. $scriptPath

Describe 'launch-pocketbase.vbs' {
    It 'prefers pwsh.exe for launching the PowerShell script' {
        $vbsPath = Join-Path $PSScriptRoot '..\scripts\launch-pocketbase.vbs'
        $vbsContent = Get-Content -LiteralPath $vbsPath -Raw

        $vbsContent.Contains('pwsh.exe') | Should Be $true
    }
}

Describe '啟動.cmd' {
    It 'points to the vbs launcher in scripts' {
        $cmdPath = Join-Path $PSScriptRoot '..\啟動.cmd'
        $cmdContent = Get-Content -LiteralPath $cmdPath -Raw

        $cmdContent.Contains('scripts\launch-pocketbase.vbs') | Should Be $true
    }
}

Describe 'Test-PocketBaseServer' {
    It 'returns true when the health request succeeds' {
        Mock Invoke-WebRequest {
            [pscustomobject]@{ StatusCode = 200 }
        }

        Test-PocketBaseServer | Should Be $true
    }

    It 'returns false when the health request throws' {
        Mock Invoke-WebRequest {
            throw 'offline'
        }

        Test-PocketBaseServer | Should Be $false
    }
}

Describe 'Get-PocketBasePaths' {
    It 'resolves pocketbase.exe from the project root even when the script is inside scripts' {
        $paths = Get-PocketBasePaths

        $paths.ExecutablePath | Should Be (Join-Path (Split-Path $PSScriptRoot -Parent) 'pocketbase.exe')
    }
}

Describe 'Wait-PocketBaseServer' {
    It 'returns true when the server becomes available before timeout' {
        Mock Test-PocketBaseServer { $script:waitChecks += 1; $script:waitChecks -ge 2 }
        $script:waitChecks = 0

        Wait-PocketBaseServer -TimeoutSeconds 1 -IntervalMilliseconds 1 | Should Be $true
    }
}

Describe 'Open-PocketBaseAdmin' {
    It 'opens the PocketBase admin url' {
        Mock Start-Process {}

        Open-PocketBaseAdmin

        Assert-MockCalled Start-Process -Exactly 1 -ParameterFilter {
            $FilePath -eq 'http://localhost:8090/'
        }
    }
}

Describe 'Open-PocketBaseBackoffice' {
    It 'opens the PocketBase backoffice url' {
        Mock Start-Process {}

        Open-PocketBaseBackoffice

        Assert-MockCalled Start-Process -Exactly 1 -ParameterFilter {
            $FilePath -eq 'http://localhost:8090/_/'
        }
    }
}

Describe 'Stop-LynnoServer' {
    It 'stops PocketBase processes that match the Lynno executable path' {
        Mock Get-Process {
            @(
                [pscustomobject]@{ Id = 11; ProcessName = 'pocketbase'; Path = 'U:\下載\pocketbase_0.36.8_windows_amd64\pocketbase.exe' },
                [pscustomobject]@{ Id = 22; ProcessName = 'pocketbase'; Path = 'C:\other\pocketbase.exe' }
            )
        }
        Mock Stop-Process {}

        $stopped = Stop-LynnoServer -ExecutablePath 'U:\下載\pocketbase_0.36.8_windows_amd64\pocketbase.exe'

        $stopped | Should Be 1
        Assert-MockCalled Stop-Process -Times 1 -Exactly -ParameterFilter { $Id -eq 11 -and $Force }
    }
}

Describe 'New-PocketBaseTrayIcon' {
    It 'uses Lynno branding in the tray UI' {
        $tray = New-PocketBaseTrayIcon

        try {
            $tray.NotifyIcon.Text | Should Be 'Lynno'
            $tray.Menu.Items.Count | Should Be 3
            $tray.Menu.Items[0].Text | Should Be '開啟 Lynno'
            $tray.Menu.Items[1].Text | Should Be '開啟後台'
            $tray.Menu.Items[2].Text | Should Be '結束'
        } finally {
            try { $tray.NotifyIcon.Dispose() } catch {}
            try { $tray.Menu.Dispose() } catch {}
            try { $tray.ApplicationContext.Dispose() } catch {}
        }
    }

    It 'can open the backoffice from the tray menu without throwing' {
        Mock Open-PocketBaseBackoffice {}
        $tray = New-PocketBaseTrayIcon

        try {
            $result = 'ok'

            try {
                $tray.Menu.Items[1].PerformClick()
            } catch {
                $result = $_.Exception.Message
            }

            $result | Should Be 'ok'
            Assert-MockCalled Open-PocketBaseBackoffice -Times 1 -Exactly -Scope It
        } finally {
            try { $tray.NotifyIcon.Dispose() } catch {}
            try { $tray.Menu.Dispose() } catch {}
            try { $tray.ApplicationContext.Dispose() } catch {}
        }
    }

    It 'can exit from the tray menu and stop the server without throwing' {
        Mock Stop-LynnoServer { 1 }
        $tray = New-PocketBaseTrayIcon

        try {
            $result = 'ok'

            try {
                $tray.Menu.Items[2].PerformClick()
            } catch {
                $result = $_.Exception.Message
            }

            $result | Should Be 'ok'
            Assert-MockCalled Stop-LynnoServer -Times 1 -Exactly -Scope It
        } finally {
            try { $tray.NotifyIcon.Dispose() } catch {}
            try { $tray.Menu.Dispose() } catch {}
            try { $tray.ApplicationContext.Dispose() } catch {}
        }
    }
}

Describe 'Ensure-PocketBaseServer' {
    BeforeEach {
        Mock Start-PocketBaseServer {}
        Mock Wait-PocketBaseServer { $true }
        Mock Open-PocketBaseAdmin {}
    }

    It 'does not start PocketBase when the server is already available' {
        Mock Test-PocketBaseServer { $true }

        Ensure-PocketBaseServer -OpenAdmin

        Assert-MockCalled Start-PocketBaseServer -Times 0 -Exactly -Scope It
        Assert-MockCalled Wait-PocketBaseServer -Times 0 -Exactly -Scope It
        Assert-MockCalled Open-PocketBaseAdmin -Times 1 -Exactly -Scope It
    }

    It 'starts PocketBase when the server is not available' {
        Mock Test-PocketBaseServer { $false }

        Ensure-PocketBaseServer -OpenAdmin

        Assert-MockCalled Start-PocketBaseServer -Times 1 -Exactly -Scope It
        Assert-MockCalled Wait-PocketBaseServer -Times 1 -Exactly -Scope It
        Assert-MockCalled Open-PocketBaseAdmin -Times 1 -Exactly -Scope It
    }
}

Describe 'Start-Launcher' {
    It 'opens the admin page and exits when another launcher instance already exists' {
        Mock Enter-LauncherSingleInstance { $null }
        Mock Exit-LauncherSingleInstance {}
        Mock Ensure-PocketBaseServer {}
        Mock Open-PocketBaseAdmin {}
        Mock New-PocketBaseTrayIcon {}

        Start-Launcher

        Assert-MockCalled Open-PocketBaseAdmin -Times 1 -Exactly -Scope It
        Assert-MockCalled Ensure-PocketBaseServer -Times 0 -Exactly -Scope It
        Assert-MockCalled New-PocketBaseTrayIcon -Times 0 -Exactly -Scope It
        Assert-MockCalled Exit-LauncherSingleInstance -Times 0 -Exactly -Scope It
    }

    It 'runs the main flow without creating a tray icon when NoTray is set' {
        Mock Enter-LauncherSingleInstance { [pscustomobject]@{ Name = 'test-mutex' } }
        Mock Exit-LauncherSingleInstance {}
        Mock Ensure-PocketBaseServer {}
        Mock New-PocketBaseTrayIcon {}

        Start-Launcher -NoTray

        Assert-MockCalled Ensure-PocketBaseServer -Times 1 -Exactly -Scope It
        Assert-MockCalled New-PocketBaseTrayIcon -Times 0 -Exactly -Scope It
        Assert-MockCalled Exit-LauncherSingleInstance -Times 1 -Exactly -Scope It
    }
}
