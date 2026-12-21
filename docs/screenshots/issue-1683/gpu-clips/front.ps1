# Holds the drive's Edge window in front until the flag file appears. ddagrab films the
# display, so a window opening behind another would film that one instead; and a full-screen
# window that is only topmost, not in the foreground, has the taskbar drawn over it. The
# window is the one Playwright launched, by its profile folder. Prints "front" once.
param([string]$Flag, [int]$Delay = 0)
Add-Type -Namespace W -Name F -MemberDefinition @'
[DllImport("user32.dll")] static extern bool SetWindowPos(System.IntPtr h, System.IntPtr after, int x, int y, int w, int t, uint f);
[DllImport("user32.dll")] static extern System.IntPtr GetForegroundWindow();
[DllImport("user32.dll")] static extern bool SetForegroundWindow(System.IntPtr h);
[DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint p);
[DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool on);
[DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
public static bool Hold(System.IntPtr h) {
  if (GetForegroundWindow() == h) return true;
  uint p, me = GetCurrentThreadId(), other = GetWindowThreadProcessId(GetForegroundWindow(), out p);
  // Windows lets only the foreground's own input queue hand the foreground on.
  AttachThreadInput(me, other, true);
  SetWindowPos(h, new System.IntPtr(-1), 0, 0, 0, 0, 0x0043);
  SetForegroundWindow(h);
  AttachThreadInput(me, other, false);
  return GetForegroundWindow() == h;
}
'@
Start-Sleep -Seconds $Delay
$said = $false
$h = [System.IntPtr]::Zero
while (-not (Test-Path $Flag)) {
  if ($h -eq [System.IntPtr]::Zero) {
    $id = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
      Where-Object { $_.CommandLine -match 'playwright_' -and $_.CommandLine -notmatch '--type=' } |
      Select-Object -First 1 -ExpandProperty ProcessId
    if ($id) { $h = (Get-Process -Id $id -ErrorAction SilentlyContinue).MainWindowHandle }
    if (-not $h) { $h = [System.IntPtr]::Zero }
  }
  if ($h -ne [System.IntPtr]::Zero -and [W.F]::Hold($h) -and -not $said) {
    [Console]::Out.WriteLine('front'); $said = $true
  }
  Start-Sleep -Milliseconds 500
}
