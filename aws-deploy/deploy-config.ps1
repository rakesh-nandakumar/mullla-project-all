# ===========================================
# Mulla Shop - AWS Deployment Configuration
# ===========================================

$REGION = "eu-north-1"
$ACCOUNT_ID = "616421593520"
$CLUSTER_NAME = "mulla-shop-cluster"
$VPC_CIDR = "10.0.0.0/16"
$PROJECT_NAME = "mulla-shop"

# Subnet CIDRs
$PUBLIC_SUBNET_1_CIDR = "10.0.1.0/24"
$PUBLIC_SUBNET_2_CIDR = "10.0.2.0/24"
$PRIVATE_SUBNET_1_CIDR = "10.0.10.0/24"
$PRIVATE_SUBNET_2_CIDR = "10.0.11.0/24"

# AZs
$AZ1 = "eu-north-1a"
$AZ2 = "eu-north-1b"

# Database
$DB_MASTER_USER = "mulla_admin"
$DB_MASTER_PASSWORD = "MullaShop2026SecureP@ss"
$DB_INSTANCE_CLASS = "db.t3.medium"

# Redis
$REDIS_NODE_TYPE = "cache.t3.micro"

# Amazon MQ
$MQ_USER = "mulla"
$MQ_PASSWORD = "MullaPass2026Secure"

# EKS Node Group
$NODE_INSTANCE_TYPE = "t3.medium"
$NODE_MIN_SIZE = 2
$NODE_MAX_SIZE = 4
$NODE_DESIRED_SIZE = 2

# ECR Repos
$ECR_REPOS = @("mulla-shop/frontend", "mulla-shop/api-gateway", "mulla-shop/auth-service", "mulla-shop/product-service", "mulla-shop/order-service")

# JWT Secret
$JWT_SECRET = "mulla-prod-jwt-secret-$(Get-Random -Maximum 999999)"
