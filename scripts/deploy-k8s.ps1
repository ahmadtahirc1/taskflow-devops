# Deploys TaskFlow to the current Kubernetes cluster using images from Docker Hub.
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\deploy-k8s.ps1 -DockerUser <your-dockerhub-name>
param([Parameter(Mandatory = $true)][string]$DockerUser)
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent

kubectl apply -f "$root\k8s\01-namespace.yaml"

# The database password goes into a Kubernetes Secret, read from .env
$env = @{}
Get-Content "$root\.env" | Where-Object { $_ -match "^\w+=" } | ForEach-Object {
    $name, $value = $_ -split "=", 2
    $env[$name] = $value
}
kubectl create secret generic taskflow-db -n taskflow `
    --from-literal=POSTGRES_DB=$($env.DB_NAME) `
    --from-literal=POSTGRES_USER=$($env.DB_USER) `
    --from-literal=POSTGRES_PASSWORD=$($env.DB_PASSWORD) `
    --dry-run=client -o yaml | kubectl apply -f -

foreach ($file in "02-database.yaml", "03-backend.yaml", "04-frontend.yaml") {
    (Get-Content "$root\k8s\$file" -Raw) -replace "DOCKER_USER", $DockerUser | kubectl apply -f -
}
foreach ($name in "db", "backend", "frontend") {
    kubectl rollout status deployment/$name -n taskflow --timeout=180s
}

$ip = (Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Select-Object -First 1).IPv4Address.IPAddress
kubectl get pods,svc -n taskflow -o wide
Write-Host "`nOpen the app:  http://localhost:8081   or   http://${ip}:8081"
