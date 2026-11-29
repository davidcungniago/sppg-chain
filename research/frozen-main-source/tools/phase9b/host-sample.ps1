$ErrorActionPreference='Stop'
$m=Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory -OperationTimeoutSec 3
$c=Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'" -OperationTimeoutSec 3
$p=@(Get-CimInstance Win32_PageFileUsage -OperationTimeoutSec 3|Select-Object AllocatedBaseSize,CurrentUsage,PeakUsage)
$d=Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'" -OperationTimeoutSec 3
$row=@{timestamp=[DateTime]::UtcNow.ToString('o');memory=($m|Select-Object CommittedBytes,CommitLimit,AvailableBytes,PagesPersec,PageReadsPersec,PageWritesPersec);pagefile=$p;cpu=$c.PercentProcessorTime;disk=($d|Select-Object Size,FreeSpace);node=@(Get-Process node -ErrorAction SilentlyContinue|Select-Object Id,WorkingSet64,PrivateMemorySize64,CPU)}
$row|ConvertTo-Json -Depth 5 -Compress
