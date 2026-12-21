# Holds the display on until the flag file appears: the screen recorder only
# duplicates the last image of a dark display. An execution-state request did
# not hold it on here, so this also sends a zero-distance mouse move every 20 s
# (MOUSEEVENTF_MOVE, 0, 0), which resets the idle timer without moving the cursor.
param([string]$Flag)
Add-Type -Namespace W -Name P -MemberDefinition @'
[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);
[DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, System.UIntPtr e);
'@
while (-not (Test-Path $Flag)) {
  [W.P]::SetThreadExecutionState([uint32]2147483651) | Out-Null
  [W.P]::mouse_event(0x0001, 0, 0, 0, [System.UIntPtr]::Zero)
  Start-Sleep -Seconds 20
}
[W.P]::SetThreadExecutionState([uint32]2147483648) | Out-Null
