# Mulla Shop — AWS Deployment Documentation

Last updated: 2026-02-06

## **Overview**

- Purpose: Document full cloud deployment performed for the Mulla Shop e‑commerce platform and explain each AWS service used and why.
- Scope: VPC & networking, EKS, ECR, RDS (MySQL), ElastiCache (Redis), Amazon MQ (RabbitMQ), Load Balancer exposure, CloudWatch, IAM, and the Kubernetes manifests used in `aws-deploy/k8s`.

---

**Architecture Summary (short)**

- VPC with 2 public and 2 private subnets across eu-north-1a/1b.
- EKS cluster (`mulla-shop-cluster`) running 3 `t3.small` worker nodes (min 3, max 6) with Cluster Autoscaler.
- Docker images pushed to ECR (5 repos) and updated for stock reservation and auth fixes.
- RDS MySQL instance for application databases with Multi‑AZ enabled.
- ElastiCache Redis for shared caching and session storage.
- Amazon MQ (RabbitMQ) for event/message bus.
- Classic ELB (created via `Service` type LoadBalancer) to expose `frontend` externally because ALB creation was blocked in this account.
- HPA + metrics-server for pod autoscaling.
- NetworkPolicies enabled with default‑deny and explicit service-to-service allow rules.
- Observability via CloudWatch addon and kube‑prometheus‑stack (Prometheus, Grafana, Alertmanager).

---

**Why these services were chosen**

- **EKS**: Managed Kubernetes to run microservices, scale pods, and integrate with AWS networking and IAM. Chosen for container orchestration, deployments, health checks, and autoscaling.
- **ECR**: Private container registry close to EKS; secure, fast image pulls, IAM-friendly.
- **RDS (MySQL 8.0)**: Managed relational DB for product, auth, and order schemas. Chosen for durability, automated backups, and familiarity of MySQL with the app.
- **ElastiCache (Redis)**: Low-latency cache for sessions and frequently read data; managed service reduces operational overhead.
- **Amazon MQ (RabbitMQ)**: Managed message broker for async events (order events, notifications). Preferred RabbitMQ semantics used by app.
- **Classic ELB (LoadBalancer service)**: Account restrictions prevented ALB/NLB creation, so Classic ELB was used to provide stable HTTP exposure for frontend.
- **CloudWatch**: Logging and observability for EKS control plane and (via addon) container insights.
- **IAM & OIDC IRSA**: Fine-grained permissions for controllers (ALB controller) and safer credentials for services.

---

## **Deployed AWS Resources (high-level)**

- VPC: `vpc-046470b244db27c2c` (10.0.0.0/16)
- Public subnets: `subnet-0a42c7816e50ae07d`, `subnet-0739697e5572eeb13`
- Private subnets: `subnet-01ab9308805850208`, `subnet-0c6b515307b6ed1f0`
- EKS cluster: `mulla-shop-cluster` (k8s 1.29)
- Node group: `mulla-shop-nodes-v2` (3 × t3.small, min 3, max 6)
- RDS MySQL endpoint: `mulla-shop-mysql.cz8gqiywsgn6.eu-north-1.rds.amazonaws.com:3306` (Multi‑AZ enabled)
- Redis endpoint: `mulla-shop-redis.ymnsl6.0001.eun1.cache.amazonaws.com:6379`
- MQ Broker endpoint: `b-a606a1e2-9a1b-4509-944d-0d6fd35508c8.mq.eu-north-1.on.aws:5671`
- ECR repositories: `mulla-shop/{api-gateway,auth-service,product-service,order-service,frontend}`
- Classic ELB (frontend): `a3c21c230c2894bcdb3e2320e1ab8797-1241009031.eu-north-1.elb.amazonaws.com`

> Note: DB and MQ credentials are stored in Kubernetes Secrets and were not included here.

---

## **Kubernetes resources applied**

Folder: `aws-deploy/k8s`

- `namespace.yaml` — creates `mulla-shop` namespace
- `configmap.yaml` — runtime configuration and internal service URLs
- `secrets.yaml` — Per‑service DB credentials, JWT secret, MQ URL (K8s secrets)
- `db-init-job.yaml` — Job to initialize databases and seed data (waits for MySQL, fixes admin password hash, order_events metadata)
- `cluster-autoscaler.yaml` — Cluster Autoscaler deployment and RBAC
- `metrics-server-patch.yaml` — metrics-server args to work with EKS
- `network-policies.yaml` — default‑deny + explicit allow policies
- `kube-prometheus-values.yaml` — lightweight Prometheus/Grafana values
- `auth-service.yaml`, `product-service.yaml`, `order-service.yaml`, `api-gateway.yaml`, `frontend.yaml` — Deployments, Services, and HPAs
- `ingress.yaml` — ALB ingress (applied then removed because ALB creation was blocked)

Important notes:

- Replica counts and HPA minReplicas were reduced to `1` for this free-tier cluster to fit on 3 × `t3.small` nodes.
- `db-init-job` was updated to poll MySQL for readiness and to exit non-zero on failure.
- Stock reservation is now atomic: order creation rolls back if stock decrease fails.

---

## **Deployment steps performed (executed commands — summary)**

1. Prepare ECR repos and push images (disable BuildKit when on OneDrive):

```powershell
$env:DOCKER_BUILDKIT=0
docker build -t mulla-shop/auth-service:latest ./backend/auth-service
aws ecr get-login-password --region eu-north-1 | docker login --username AWS --password-stdin 616421593520.dkr.ecr.eu-north-1.amazonaws.com
docker tag mulla-shop/auth-service:latest 616421593520.dkr.ecr.eu-north-1.amazonaws.com/mulla-shop/auth-service:latest
docker push 616421593520.dkr.ecr.eu-north-1.amazonaws.com/mulla-shop/auth-service:latest
```

2. Create VPC, subnets, IGW, NAT Gateway, route tables, and security groups (scripted via PowerShell/CLI in `aws-deploy/deploy.ps1`).
3. Create IAM roles for EKS control plane and nodegroup, attach AWS managed policies.
4. Create EKS cluster and Nodegroup, configure `kubectl`.
5. Provision managed services: RDS MySQL, ElastiCache Redis, Amazon MQ RabbitMQ.
6. Apply Kubernetes resources: namespace, configmaps, secrets, `db-init-job` (wait until DB seeded), deployments and services.
7. Attempted ALB installation and ingress (created OIDC and IAM policy, installed AWS Load Balancer Controller via Helm). ALB creation failed due to account restrictions; switched to exposing frontend via `Service` of type `LoadBalancer` which resulted in a Classic ELB.
8. Enabled CloudWatch Observability addon for EKS and verified control-plane logging.
9. Installed metrics-server, enabled Cluster Autoscaler, and validated HPAs show real CPU metrics.
10. Enabled NetworkPolicies in AWS VPC CNI and applied default‑deny + allow rules.
11. Installed kube‑prometheus‑stack (Prometheus, Grafana, Alertmanager) with lightweight resources.

---

## **How to access the running application**

- Frontend (public): http://a3c21c230c2894bcdb3e2320e1ab8797-1241009031.eu-north-1.elb.amazonaws.com
- API (internal to cluster): `api-gateway` service at `api-gateway:3000` (accessible via frontend proxy for public access)

API sample tests performed from deployment machine:

```powershell
Invoke-WebRequest "http://<ELB_DNS>/api/products"
Invoke-WebRequest "http://<ELB_DNS>/api/categories"
```

(Order endpoints are protected and return 401 without auth.)

---

## **Security & Networking**

- Security Groups: separate SGs for EKS nodes, RDS, Redis, and MQ; RDS SG allowed access from the actual node SG used by the worker instances.
- Kubernetes NetworkPolicies: default‑deny ingress, explicit allow per service, and restricted egress (DNS, DB, Redis, MQ, HTTPS).
- Subnet tagging: public subnets tagged `kubernetes.io/role/elb=1` and cluster tag `kubernetes.io/cluster/mulla-shop-cluster=shared` to allow load-balancer discovery.
- IAM: Used OIDC provider + IRSA for AWS Load Balancer Controller. Node and cluster roles follow least-privilege (attached minimal required managed policies).

---

## **Limitations, issues & mitigations**

- ALB/NLB creation failed due to AWS account restrictions (free/new account policy) with error: "This AWS account currently does not support creating load balancers." — mitigation: used Classic ELB via `Service` LoadBalancer which succeeded.
- Running on `t3.small` nodes (free-tier limitations) requires careful sizing; HPAs set conservatively and replicas lowered to 1.
- t3.medium nodegroup creation is blocked by free-tier eligibility.
- Secrets are in Kubernetes Secrets — consider using AWS Secrets Manager or SSM Parameter Store for production.

---

## **Operational & Next Steps**

- Add automated CI/CD to build, test, and push images to ECR.
- Replace Classic ELB with ALB (path-based routing & WAF) after AWS account restrictions removed.
- Enable backups and snapshots for RDS and configure retention policies.
- Move secrets to AWS Secrets Manager and enable automatic rotation where applicable.
- Add more nodes (or fargate profiles) for resilience and autoscaling based on load.
- Expose Grafana via LoadBalancer or secure port-forward for dashboards (admin password in monitoring secret).
- Configure HTTPS via ACM certificates and ALB (or CloudFront) for secure public access.

---

## **Files changed during deployment**

- `aws-deploy/k8s/db-init-job.yaml` — added MySQL readiness polling, fixed admin password hash, order_events metadata.
- `aws-deploy/k8s/secrets.yaml` — per‑service DB users and corrected credentials.
- `aws-deploy/k8s/network-policies.yaml` — default‑deny + explicit allow policies.
- `aws-deploy/k8s/cluster-autoscaler.yaml` — autoscaler IRSA + deployment.
- `aws-deploy/k8s/metrics-server-patch.yaml` — EKS-compatible metrics-server args.
- `aws-deploy/k8s/kube-prometheus-values.yaml` — lightweight Prometheus/Grafana values.
- Kubernetes deployment/service manifests under `aws-deploy/k8s/*` — updated image references to ECR and replica counts.

---

## **Text-Based Architecture Diagram**

Below is a compact ASCII/text diagram of the overall architecture:

```
                             Internet
                                |
                        Classic ELB (frontend)
                                |
                          VPC Public Subnets
                                |
                     ------------------------------
                     |        EKS Cluster          |
                     |  (mulla-shop-cluster)       |
                     |  - NodeGroup (t3.small x3)  |
                     |  - Pods: frontend, api,     |
                     |    auth, product, order     |
                     ------------------------------
                               |      |      |
               internal DNS   |      |      |  Internal Cluster DNS
                 requests     |      |      |
                      api-gateway  auth-service  product-service  order-service
                            |         |             |               |
                            |         |             |               |
                     ---------------- VPC Private Subnets --------------
                                 |         |             |               |
                           RDS MySQL   ElastiCache     Amazon MQ (RabbitMQ)
                                 |
                         Prometheus + Grafana

```

---

## **PlantUML Diagram Source**

See `aws-architecture.puml` in the repo (full PlantUML below).

(To render: use PlantUML or an online PlantUML server.)

---

## **How to export this markdown to Word (.docx)**

If you want a Word file, install `pandoc` and run:

```bash
pandoc aws-deployment-docs.md -o aws-deployment-docs.docx
```

---

## **Contact & Handover**

If you want, I can:

- produce a `.docx` here and place it in the workspace (using `pandoc` if available),
- convert PlantUML to PNG and include it in the doc,
- add a CI/CD pipeline example (GitHub Actions) to automate image builds and deployment.

---

**END**
