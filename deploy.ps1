param([string]$Message = "Update site")

git add -A
git status -s
git commit -m $Message
if ($LASTEXITCODE -eq 0) {
    git push origin main
} else {
    Write-Host "Nothing to commit (or commit failed)." -ForegroundColor Yellow
}