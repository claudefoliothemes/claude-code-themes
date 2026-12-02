# System Monitor theme: the Windows reader. Prints one line every 5 seconds:
#   S|cpu %|clock MHz|cpu temp C|memory used MB|memory total MB|gpu %, gpu temp C, vram used MB, vram total MB
# A reading this machine cannot give is left empty. Reads only; changes nothing.
# Single quotes only: the theme passes this text to powershell -Command as one argument.
$ErrorActionPreference = 'SilentlyContinue'
$smi = (Get-Command nvidia-smi).Source
$chip = Get-CimInstance Win32_Processor | Select-Object -First 1
$total = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1MB)
while ($true) {
  $cpu = ''
  $mhz = ''
  $p = Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter 'Name=''_Total'''
  if ($p) {
    $cpu = [math]::Min(100, [int]$p.PercentProcessorUtility)
    $mhz = [int]($chip.MaxClockSpeed * $p.PercentProcessorPerformance / 100)
  } else {
    $cpu = [int](Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $mhz = [int]$chip.CurrentClockSpeed
  }
  $used = $total - [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1KB)
  # Windows itself gives no trustworthy CPU temperature. If LibreHardwareMonitor or
  # OpenHardwareMonitor is running, it publishes one, and that is the only source used.
  $temp = ''
  foreach ($space in 'root/LibreHardwareMonitor', 'root/OpenHardwareMonitor') {
    $hot = Get-CimInstance -Namespace $space -ClassName Sensor -Filter 'SensorType=''Temperature''' | Where-Object { $_.Identifier -match 'cpu' } | Sort-Object Value -Descending | Select-Object -First 1
    if ($hot) { $temp = [int]$hot.Value; break }
  }
  $gpu = ''
  if ($smi) { $gpu = (& $smi --query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total --format=csv,noheader,nounits | Select-Object -First 1) }
  try { [Console]::Out.WriteLine('S|' + $cpu + '|' + $mhz + '|' + $temp + '|' + $used + '|' + $total + '|' + $gpu) } catch { exit }
  Start-Sleep -Seconds 5
}
