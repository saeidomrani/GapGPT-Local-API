param(
    [string]$ServerHost = "127.0.0.1",
    [int]$Port = 8080,
    [string]$Model = "gpt-6-astra",
    [string]$Prompt = "سلام! فقط بگو اتصال موفق بود."
)

$BaseUrl = "http" + "://" + $ServerHost + ":" + $Port

Write-Host "1) Checking /health ..." -ForegroundColor Cyan
$health = Invoke-RestMethod -Uri "$BaseUrl/health" -Method Get
$health | ConvertTo-Json -Depth 4

Write-Host "`n2) Checking /v1/models ..." -ForegroundColor Cyan
$models = Invoke-RestMethod -Uri "$BaseUrl/v1/models" -Method Get -Headers @{ Authorization = "Bearer sk-gapgpt" }
Write-Host ("Total models: " + $models.data.Count) -ForegroundColor Green

if (-not $health.authenticated) {
    Write-Host "`n[!] Not logged in yet. Open $BaseUrl/dashboard in your browser and sign in to GapGPT first." -ForegroundColor Yellow
    exit 0
}

Write-Host "`n3) Testing /v1/chat/completions ..." -ForegroundColor Cyan
$body = @{
    model = $Model
    stream = $false
    messages = @(
        @{ role = "user"; content = $Prompt }
    )
} | ConvertTo-Json -Depth 5

$resp = Invoke-RestMethod -Uri "$BaseUrl/v1/chat/completions" `
    -Method Post `
    -Headers @{ Authorization = "Bearer sk-gapgpt"; "Content-Type" = "application/json; charset=utf-8"; "X-New-Chat" = "true" } `
    -Body ([System.Text.Encoding]::UTF8.GetBytes($body))

Write-Host "`nResponse:" -ForegroundColor Green
Write-Host $resp.choices[0].message.content
