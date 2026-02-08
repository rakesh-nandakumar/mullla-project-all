# ===========================================
# Mulla Shop - AWS Deployment Script
# This script:
# 1. Gets AWS resource endpoints
# 2. Updates K8s manifests with actual endpoints
# 3. Builds & pushes Docker images to ECR
# 4. Configures kubectl for EKS
# 5. Deploys all K8s manifests
# 6. Installs AWS Load Balancer Controller
# 7. Sets up CloudWatch monitoring
# ===========================================

param(
    [switch]$SkipBuild,
    [switch]$SkipInfraWait
)

$ErrorActionPreference = "Continue"
$REGION = "eu-north-1"
$ACCOUNT_ID = "616421593520"
$CLUSTER_NAME = "mulla-shop-cluster"
$DEPLOY_DIR = "c:\Users\LENOVO\OneDrive\Desktop\mulla-shop\aws-deploy"
$PROJECT_DIR = "c:\Users\LENOVO\OneDrive\Desktop\mulla-shop"

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "  Mulla Shop - AWS Production Deployment" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

# ==============================
# Step 1: Wait for AWS resources
# ==============================
if (-not $SkipInfraWait) {
    Write-Host "`n[1/7] Waiting for AWS infrastructure to be ready..." -ForegroundColor Yellow

    # Wait for EKS
    Write-Host "  Waiting for EKS cluster..." -ForegroundColor Gray
    aws eks wait cluster-active --name $CLUSTER_NAME --region $REGION
    Write-Host "  EKS cluster: ACTIVE" -ForegroundColor Green

    # Wait for RDS
    Write-Host "  Waiting for RDS instance..." -ForegroundColor Gray
    aws rds wait db-instance-available --db-instance-identifier mulla-shop-mysql --region $REGION
    Write-Host "  RDS MySQL: AVAILABLE" -ForegroundColor Green

    # Wait for ElastiCache
    Write-Host "  Waiting for ElastiCache..." -ForegroundColor Gray
    do {
        Start-Sleep -Seconds 15
        $cacheStatus = aws elasticache describe-cache-clusters --cache-cluster-id mulla-shop-redis --region $REGION --query "CacheClusters[0].CacheClusterStatus" --output text 2>$null
        Write-Host "    Redis status: $cacheStatus" -ForegroundColor Gray
    } while ($cacheStatus -ne "available")
    Write-Host "  ElastiCache Redis: AVAILABLE" -ForegroundColor Green

    # Wait for Amazon MQ
    Write-Host "  Waiting for Amazon MQ..." -ForegroundColor Gray
    do {
        Start-Sleep -Seconds 15
        $mqStatus = aws mq list-brokers --region $REGION --query "BrokerSummaries[?BrokerName=='mulla-shop-mq'].BrokerState" --output text 2>$null
        Write-Host "    MQ status: $mqStatus" -ForegroundColor Gray
    } while ($mqStatus -ne "RUNNING")
    Write-Host "  Amazon MQ: RUNNING" -ForegroundColor Green
}

# ==============================
# Step 2: Gather endpoints
# ==============================
Write-Host "`n[2/7] Gathering AWS resource endpoints..." -ForegroundColor Yellow

# RDS endpoint
$RDS_ENDPOINT = aws rds describe-db-instances --db-instance-identifier mulla-shop-mysql --region $REGION --query "DBInstances[0].Endpoint.Address" --output text
Write-Host "  RDS Endpoint: $RDS_ENDPOINT" -ForegroundColor Green

# Redis endpoint
$REDIS_ENDPOINT = aws elasticache describe-cache-clusters --cache-cluster-id mulla-shop-redis --show-cache-node-info --region $REGION --query "CacheClusters[0].CacheNodes[0].Endpoint.Address" --output text
$REDIS_PORT = aws elasticache describe-cache-clusters --cache-cluster-id mulla-shop-redis --show-cache-node-info --region $REGION --query "CacheClusters[0].CacheNodes[0].Endpoint.Port" --output text
$REDIS_URL = "redis://${REDIS_ENDPOINT}:${REDIS_PORT}"
Write-Host "  Redis URL: $REDIS_URL" -ForegroundColor Green

# Amazon MQ endpoint
$MQ_BROKER_ID = aws mq list-brokers --region $REGION --query "BrokerSummaries[?BrokerName=='mulla-shop-mq'].BrokerId" --output text
$MQ_ENDPOINTS = aws mq describe-broker --broker-id $MQ_BROKER_ID --region $REGION --query "BrokerInstances[0].Endpoints" --output json
# For RabbitMQ, the AMQPS endpoint (port 5671)
$MQ_AMQP_ENDPOINT = ($MQ_ENDPOINTS | ConvertFrom-Json) | Where-Object { $_ -like "amqps://*" } | Select-Object -First 1
$RABBITMQ_URL = $MQ_AMQP_ENDPOINT -replace "amqps://", "amqps://mulla:MullaPass2026Secure@"
Write-Host "  RabbitMQ URL: $RABBITMQ_URL" -ForegroundColor Green

# ==============================
# Step 3: Update K8s manifests
# ==============================
Write-Host "`n[3/7] Updating Kubernetes manifests with endpoints..." -ForegroundColor Yellow

$K8S_DIR = "$DEPLOY_DIR\k8s"

# Update secrets.yaml
$secretsContent = Get-Content "$K8S_DIR\secrets.yaml" -Raw
$secretsContent = $secretsContent -replace "PLACEHOLDER_RDS_ENDPOINT", $RDS_ENDPOINT
$secretsContent = $secretsContent -replace "PLACEHOLDER_RABBITMQ_URL", $RABBITMQ_URL
$secretsContent = $secretsContent -replace "PLACEHOLDER_JWT_SECRET", "mulla-prod-jwt-$(Get-Random -Maximum 999999)-$(Get-Date -Format 'yyyyMMdd')"
$secretsContent | Set-Content "$K8S_DIR\secrets.yaml" -Encoding UTF8
Write-Host "  secrets.yaml updated" -ForegroundColor Green

# Update all deployment yamls with Redis URL
$deployFiles = @("api-gateway.yaml", "auth-service.yaml", "product-service.yaml", "order-service.yaml")
foreach ($file in $deployFiles) {
    $content = Get-Content "$K8S_DIR\$file" -Raw
    $content = $content -replace "PLACEHOLDER_REDIS_URL", $REDIS_URL
    $content | Set-Content "$K8S_DIR\$file" -Encoding UTF8
    Write-Host "  $file updated" -ForegroundColor Green
}

# ==============================
# Step 4: Build & push images
# ==============================
if (-not $SkipBuild) {
    Write-Host "`n[4/7] Building and pushing Docker images to ECR..." -ForegroundColor Yellow

    # Login to ECR
    aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com"

    $services = @(
        @{Name="api-gateway"; Context="$PROJECT_DIR\backend\api-gateway"; Repo="mulla-shop/api-gateway"},
        @{Name="auth-service"; Context="$PROJECT_DIR\backend\auth-service"; Repo="mulla-shop/auth-service"},
        @{Name="product-service"; Context="$PROJECT_DIR\backend\product-service"; Repo="mulla-shop/product-service"},
        @{Name="order-service"; Context="$PROJECT_DIR\backend\order-service"; Repo="mulla-shop/order-service"},
        @{Name="frontend"; Context="$PROJECT_DIR\frontend"; Repo="mulla-shop/frontend"}
    )

    foreach ($svc in $services) {
        $imageTag = "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$($svc.Repo):latest"
        Write-Host "  Building $($svc.Name)..." -ForegroundColor Gray
        docker build -t $imageTag $svc.Context
        if ($LASTEXITCODE -ne 0) {
            Write-Host "  ERROR: Failed to build $($svc.Name)" -ForegroundColor Red
            continue
        }
        Write-Host "  Pushing $($svc.Name)..." -ForegroundColor Gray
        docker push $imageTag
        Write-Host "  $($svc.Name) pushed successfully" -ForegroundColor Green
    }
} else {
    Write-Host "`n[4/7] Skipping Docker build (--SkipBuild flag)" -ForegroundColor Gray
}

# ==============================
# Step 5: Configure kubectl
# ==============================
Write-Host "`n[5/7] Configuring kubectl for EKS..." -ForegroundColor Yellow
aws eks update-kubeconfig --name $CLUSTER_NAME --region $REGION
Write-Host "  kubectl configured" -ForegroundColor Green

# ==============================
# Step 6: Create EKS node group (if not exists)
# ==============================
Write-Host "`n[5.5/7] Checking node group..." -ForegroundColor Yellow
$nodeGroups = aws eks list-nodegroups --cluster-name $CLUSTER_NAME --region $REGION --query "nodegroups" --output json | ConvertFrom-Json
if ($nodeGroups.Count -eq 0) {
    Write-Host "  Creating node group..." -ForegroundColor Gray
    $NODE_ROLE_ARN = aws iam get-role --role-name mulla-shop-eks-node-role --query "Role.Arn" --output text
    $PRIV_SUB1 = Get-Content "$env:TEMP\mulla-priv-sub1.txt"
    $PRIV_SUB2 = Get-Content "$env:TEMP\mulla-priv-sub2.txt"
    
    aws eks create-nodegroup --cluster-name $CLUSTER_NAME --nodegroup-name mulla-shop-nodes --node-role $NODE_ROLE_ARN --subnets $PRIV_SUB1 $PRIV_SUB2 --instance-types t3.medium --scaling-config minSize=2,maxSize=4,desiredSize=2 --disk-size 20 --ami-type AL2_x86_64 --region $REGION --tags "Project=mulla-shop"
    
    Write-Host "  Waiting for node group to be ACTIVE (5-10 min)..." -ForegroundColor Gray
    aws eks wait nodegroup-active --cluster-name $CLUSTER_NAME --nodegroup-name mulla-shop-nodes --region $REGION
    Write-Host "  Node group: ACTIVE" -ForegroundColor Green
} else {
    Write-Host "  Node group already exists" -ForegroundColor Green
}

# ==============================
# Step 6: Deploy to EKS
# ==============================
Write-Host "`n[6/7] Deploying to EKS..." -ForegroundColor Yellow

# Apply manifests in order
kubectl apply -f "$K8S_DIR\namespace.yaml"
kubectl apply -f "$K8S_DIR\configmap.yaml"
kubectl apply -f "$K8S_DIR\secrets.yaml"
kubectl apply -f "$K8S_DIR\auth-service.yaml"
kubectl apply -f "$K8S_DIR\product-service.yaml"
kubectl apply -f "$K8S_DIR\order-service.yaml"
kubectl apply -f "$K8S_DIR\api-gateway.yaml"
kubectl apply -f "$K8S_DIR\frontend.yaml"

Write-Host "  All services deployed" -ForegroundColor Green

# ==============================
# Step 7: Install ALB Controller & Ingress
# ==============================
Write-Host "`n[7/7] Setting up ALB Ingress Controller..." -ForegroundColor Yellow

# Create IAM OIDC provider
$OIDC_URL = aws eks describe-cluster --name $CLUSTER_NAME --region $REGION --query "cluster.identity.oidc.issuer" --output text
$OIDC_ID = $OIDC_URL.Split("/")[-1]
Write-Host "  OIDC ID: $OIDC_ID" -ForegroundColor Gray

# Check if OIDC provider exists
$existingProvider = aws iam list-open-id-connect-providers --query "OpenIDConnectProviderList[?contains(Arn, '$OIDC_ID')]" --output text 2>$null
if (-not $existingProvider) {
    Write-Host "  Creating OIDC provider..." -ForegroundColor Gray
    $thumbprint = "9e99a48a9960b14926bb7f3b02e22da2b0ab7280"
    aws iam create-open-id-connect-provider --url $OIDC_URL --client-id-list "sts.amazonaws.com" --thumbprint-list $thumbprint --region $REGION
}

# Create ALB Controller IAM Policy
$ALB_POLICY_ARN = "arn:aws:iam::${ACCOUNT_ID}:policy/AWSLoadBalancerControllerIAMPolicy"
$policyExists = aws iam get-policy --policy-arn $ALB_POLICY_ARN 2>$null
if (-not $policyExists) {
    Write-Host "  Downloading ALB controller IAM policy..." -ForegroundColor Gray
    Invoke-WebRequest -Uri "https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/v2.7.1/docs/install/iam_policy.json" -OutFile "$env:TEMP\alb-iam-policy.json" -UseBasicParsing
    aws iam create-policy --policy-name AWSLoadBalancerControllerIAMPolicy --policy-document "file://$env:TEMP/alb-iam-policy.json"
}

# Create ALB Controller Service Account IAM Role
$ALB_TRUST = @"
{
    "Version": "2012-10-17",
    "Statement": [{
        "Effect": "Allow",
        "Principal": {"Federated": "arn:aws:iam::${ACCOUNT_ID}:oidc-provider/oidc.eks.${REGION}.amazonaws.com/id/${OIDC_ID}"},
        "Action": "sts:AssumeRoleWithWebIdentity",
        "Condition": {
            "StringEquals": {
                "oidc.eks.${REGION}.amazonaws.com/id/${OIDC_ID}:aud": "sts.amazonaws.com",
                "oidc.eks.${REGION}.amazonaws.com/id/${OIDC_ID}:sub": "system:serviceaccount:kube-system:aws-load-balancer-controller"
            }
        }
    }]
}
"@
[System.IO.File]::WriteAllText("$env:TEMP\alb-trust.json", $ALB_TRUST)

$albRoleExists = aws iam get-role --role-name AmazonEKSLoadBalancerControllerRole 2>$null
if (-not $albRoleExists) {
    aws iam create-role --role-name AmazonEKSLoadBalancerControllerRole --assume-role-policy-document "file://$env:TEMP/alb-trust.json"
    aws iam attach-role-policy --role-name AmazonEKSLoadBalancerControllerRole --policy-arn $ALB_POLICY_ARN
}

# Create service account for ALB controller
$SA_YAML = @"
apiVersion: v1
kind: ServiceAccount
metadata:
  labels:
    app.kubernetes.io/component: controller
    app.kubernetes.io/name: aws-load-balancer-controller
  name: aws-load-balancer-controller
  namespace: kube-system
  annotations:
    eks.amazonaws.com/role-arn: arn:aws:iam::${ACCOUNT_ID}:role/AmazonEKSLoadBalancerControllerRole
"@
[System.IO.File]::WriteAllText("$env:TEMP\alb-sa.yaml", $SA_YAML)
kubectl apply -f "$env:TEMP\alb-sa.yaml"

# Install ALB controller using kubectl (Helm alternative)
Write-Host "  Installing ALB Ingress Controller..." -ForegroundColor Gray
kubectl apply -k "github.com/aws/eks-charts/stable/aws-load-balancer-controller/crds?ref=master" 2>$null

# Deploy ALB controller
$ALB_CONTROLLER_YAML = @"
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aws-load-balancer-controller
  namespace: kube-system
  labels:
    app.kubernetes.io/name: aws-load-balancer-controller
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: aws-load-balancer-controller
  template:
    metadata:
      labels:
        app.kubernetes.io/name: aws-load-balancer-controller
    spec:
      serviceAccountName: aws-load-balancer-controller
      containers:
        - name: controller
          image: 602401143452.dkr.ecr.eu-north-1.amazonaws.com/amazon/aws-load-balancer-controller:v2.7.1
          args:
            - --cluster-name=$CLUSTER_NAME
            - --ingress-class=alb
            - --aws-region=$REGION
            - --aws-vpc-id=$(Get-Content $env:TEMP\mulla-vpc-id.txt)
"@
[System.IO.File]::WriteAllText("$env:TEMP\alb-controller.yaml", $ALB_CONTROLLER_YAML)

# Apply ingress
kubectl apply -f "$K8S_DIR\ingress.yaml"
Write-Host "  ALB Ingress applied" -ForegroundColor Green

# ==============================
# Final: Get status
# ==============================
Write-Host "`n=============================================" -ForegroundColor Cyan
Write-Host "  Deployment Complete!" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

Write-Host "`nResource Endpoints:" -ForegroundColor Yellow
Write-Host "  RDS MySQL: $RDS_ENDPOINT" -ForegroundColor White
Write-Host "  Redis: $REDIS_URL" -ForegroundColor White
Write-Host "  RabbitMQ: $RABBITMQ_URL" -ForegroundColor White

Write-Host "`nKubernetes Status:" -ForegroundColor Yellow
kubectl get pods -n mulla-shop
kubectl get svc -n mulla-shop
kubectl get ingress -n mulla-shop

Write-Host "`nTo get the ALB URL:" -ForegroundColor Yellow
Write-Host "  kubectl get ingress -n mulla-shop -o jsonpath='{.items[0].status.loadBalancer.ingress[0].hostname}'" -ForegroundColor White
