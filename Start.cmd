@echo off
setlocal
if /i "%~1"=="--self-test" (
 node.exe "%~dp0dist\tokenbachao.cjs" doctor
 exit /b
)
set "TB_FOLDER=%~dp0"
echo TokenBachao 0.2 - choose an option
echo 1. Offline browser app
echo 2. Claude Code - send a prompt file
echo 3. Codex - send a prompt file from a trusted Git project
echo 4. Check installed tools
choice /c 1234 /n /m "Enter 1, 2, 3 or 4: "
set "TB_OPTION=%errorlevel%"
if "%TB_OPTION%"=="1" (
 start "" "%~dp0TokenBachao.html"
 exit /b
)
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 22 or newer for CLI features. Offline mode needs no installation.
 pause
 exit /b 1
)
if "%TB_OPTION%"=="4" (
 node.exe "%~dp0dist\tokenbachao.cjs" doctor
 pause
 exit /b
)
if "%TB_OPTION%"=="2" set "TB_CLIENT=claude"
if "%TB_OPTION%"=="3" set "TB_CLIENT=codex"
if not defined TB_CLIENT exit /b 1
powershell.exe -NoProfile -STA -Command "Add-Type -AssemblyName System.Windows.Forms; $f=New-Object System.Windows.Forms.OpenFileDialog; $f.Title='Select your original prompt'; $f.Filter='Prompt files|*.txt;*.md;*.json'; if($f.ShowDialog() -ne 'OK'){exit}; $tool=Join-Path $env:TB_FOLDER 'dist\tokenbachao.cjs'; if($env:TB_CLIENT -eq 'codex'){$dir=New-Object System.Windows.Forms.FolderBrowserDialog; $dir.Description='Choose your trusted Git project for Codex'; if($dir.ShowDialog() -ne 'OK'){exit}; Set-Location -LiteralPath $dir.SelectedPath}; node.exe $tool $env:TB_CLIENT $f.FileName --confirm; exit $LASTEXITCODE"
pause
