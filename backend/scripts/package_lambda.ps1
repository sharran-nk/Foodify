$ErrorActionPreference = "Stop"

$stagingDir = "D:\food-del\backend-staging"
$zipOutput = "D:\food-del\backend-lambda-deployment.zip"

Write-Host "Cleaning up any old staging/zip files..."
if (Test-Path $stagingDir) { Remove-Item -Recurse -Force $stagingDir }
if (Test-Path $zipOutput) { Remove-Item -Force $zipOutput }

Write-Host "Creating staging directory..."
New-Item -ItemType Directory -Path $stagingDir | Out-Null

Write-Host "Copying backend application files..."
Copy-Item "D:\food-del\backend\package.json" -Destination $stagingDir
Copy-Item "D:\food-del\backend\package-lock.json" -Destination $stagingDir
Copy-Item "D:\food-del\backend\app.js" -Destination $stagingDir
Copy-Item "D:\food-del\backend\lambda.js" -Destination $stagingDir
Copy-Item "D:\food-del\backend\server.js" -Destination $stagingDir

Copy-Item -Recurse "D:\food-del\backend\config" -Destination $stagingDir
Copy-Item -Recurse "D:\food-del\backend\controllers" -Destination $stagingDir
Copy-Item -Recurse "D:\food-del\backend\middleware" -Destination $stagingDir
Copy-Item -Recurse "D:\food-del\backend\models" -Destination $stagingDir
Copy-Item -Recurse "D:\food-del\backend\routes" -Destination $stagingDir

Write-Host "Installing production dependencies only (excluding devDependencies)..."
Set-Location $stagingDir
& npm ci --omit=dev

Write-Host "Compressing Lambda package..."
Set-Location "D:\food-del"
Compress-Archive -Path "$stagingDir\*" -DestinationPath $zipOutput -Force

Write-Host "Cleaning up staging directory..."
Remove-Item -Recurse -Force $stagingDir

$item = Get-Item $zipOutput
Write-Host "Lambda Package Created: $($item.FullName)"
Write-Host "Size: $([math]::round($item.Length / 1MB, 2)) MB ($($item.Length) bytes)"
