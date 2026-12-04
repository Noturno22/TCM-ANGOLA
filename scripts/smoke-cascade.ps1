$ErrorActionPreference = 'Stop'
$token = (Get-Content "$env:USERPROFILE\.supabase\access-token" -Raw).Trim()

function ConvertTo-JsonString([string]$Value) {
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append('"')
  foreach ($ch in $Value.ToCharArray()) {
    switch ($ch) {
      '"'  { [void]$sb.Append('\"') }
      '\'  { [void]$sb.Append('\\') }
      "`n" { [void]$sb.Append('\n') }
      "`r" { [void]$sb.Append('\r') }
      "`t" { [void]$sb.Append('\t') }
      default { [void]$sb.Append($ch) }
    }
  }
  [void]$sb.Append('"')
  return $sb.ToString()
}

function Run-Sql([string]$sql) {
  $body = '{"query":' + (ConvertTo-JsonString $sql) + '}'
  $wc = New-Object System.Net.WebClient
  $wc.Headers['Authorization'] = "Bearer $token"
  $wc.Headers['Content-Type'] = 'application/json'
  $wc.Encoding = [System.Text.Encoding]::UTF8
  try {
    return $wc.UploadString('https://api.supabase.com/v1/projects/wkzjdcnxxkcyxbfylrmx/database/query', 'POST', $body)
  }
  catch {
    $inner = $_.Exception.InnerException
    if ($inner -and $inner.Response) {
      $r = New-Object System.IO.StreamReader($inner.Response.GetResponseStream())
      throw $r.ReadToEnd()
    }
    throw $_.Exception.Message
  }
}

# 1. FK depois da migração
$fk = Run-Sql "select pg_get_constraintdef(oid) from pg_constraint where conname = 'accounts_user_id_fkey';"
Write-Host "FK: $fk"

# 2. criar user de teste
$keys = Invoke-RestMethod -Uri 'https://api.supabase.com/v1/projects/wkzjdcnxxkcyxbfylrmx/api-keys' -Headers @{ Authorization = "Bearer $token" }
$svc = ($keys | Where-Object { $_.id -eq 'service_role' }).api_key
$url = 'https://wkzjdcnxxkcyxbfylrmx.supabase.co'
$body = @{ email = 'smoke-cascade@tcm-online.dev'; password = 'Smoke!2345'; email_confirm = $true } | ConvertTo-Json
$u = Invoke-RestMethod -Uri "$url/auth/v1/admin/users" -Method Post -Headers @{ apikey = $svc; Authorization = "Bearer $svc"; 'Content-Type' = 'application/json' } -Body $body
$uid = $u.id
Write-Host "user criado: $uid"
Start-Sleep -Seconds 2
$probe = Run-Sql "select (select count(*) from public.profiles where id = '$uid') as profiles, (select count(*) from public.accounts where user_id = '$uid') as accounts;"
Write-Host "antes do delete: $probe"

# 3. delete via GoTrue admin (falhava com 500 antes)
$h = @{ apikey = $svc; Authorization = "Bearer $svc" }
try {
  Invoke-RestMethod -Uri "$url/auth/v1/admin/users/$uid" -Method Delete -Headers $h | Out-Null
  Write-Host "delete: OK"
}
catch {
  Write-Host "delete: ERR $($_.Exception.Message)"
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
Start-Sleep -Seconds 2
$after = Run-Sql "select (select count(*) from public.profiles where id = '$uid') as profiles, (select count(*) from public.accounts where user_id = '$uid') as accounts, (select count(*) from auth.users where id = '$uid') as authusers;"
Write-Host "depois do delete: $after"

# 4. gate
$g = $after | ConvertFrom-Json
$row = $g[0]
if ([int]$row.profiles -eq 0 -and [int]$row.accounts -eq 0 -and [int]$row.authusers -eq 0) {
  Write-Host 'PASS: cascade completo'
  exit 0
}
Write-Host 'FAIL'
exit 1
