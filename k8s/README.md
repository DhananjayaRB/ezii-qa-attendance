# Kubernetes Deployment Guide

This directory contains Kubernetes manifests for deploying the Attendance Management System to a Kubernetes cluster.

## Files Overview

- `deployment.yaml` - Main application deployment with 2 replicas
- `service.yaml` - ClusterIP service exposing the application
- `ingress.yaml` - Ingress configuration for external access
- `configmap.yaml` - Non-sensitive configuration variables
- `secret.yaml` - Sensitive configuration like database credentials
- `hpa.yaml` - Horizontal Pod Autoscaler for scaling

## Prerequisites

1. Kubernetes cluster (1.19+)
2. kubectl configured to access your cluster
3. NGINX Ingress Controller or Azure Application Gateway Ingress Controller
4. PostgreSQL database (external or in-cluster)

## Deployment Steps

### 1. Update Secrets and Configuration

Before deploying, update the secret values in `secret.yaml`:

```bash
# Encode your actual values
echo -n "your_database_url" | base64
echo -n "your_jwt_secret" | base64
# Update secret.yaml with the encoded values
```

### 2. Deploy the Application

```bash
# Apply all manifests
kubectl apply -f k8s/

# Or apply them in order
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml
```

### 3. Verify Deployment

```bash
# Check pod status
kubectl get pods -l app=attendance-management

# Check service
kubectl get service attendance-management-service

# Check ingress
kubectl get ingress attendance-management-ingress

# View logs
kubectl logs -l app=attendance-management -f
```

## Environment Variables

### ConfigMap Variables (Non-sensitive)
- `NODE_ENV` - Application environment
- `PORT` - Server port
- `LOG_LEVEL` - Logging level
- Database pool settings

### Secret Variables (Sensitive)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - JWT signing secret
- `SESSION_SECRET` - Session encryption secret
- API keys and OAuth credentials

## Scaling

The deployment includes:
- **Initial replicas**: 2 pods
- **HPA**: Auto-scales 2-10 pods based on CPU (70%) and memory (80%)
- **Resource limits**: 512Mi memory, 500m CPU per pod

## Monitoring

Health checks are configured:
- **Readiness probe**: `/health` endpoint every 5s
- **Liveness probe**: `/health` endpoint every 10s

## Security

Security features enabled:
- Non-root user (1001)
- Read-only root filesystem disabled (for logs/temp files)
- No privilege escalation
- All capabilities dropped

## Ingress Configuration

The ingress supports:
- **NGINX Ingress Controller**: Standard annotations
- **Azure Application Gateway**: AGIC annotations
- **TLS termination**: Configured for HTTPS
- **Host-based routing**: Set via `APP_HOSTNAME` environment variable

## Troubleshooting

```bash
# Check pod events
kubectl describe pod <pod-name>

# View application logs
kubectl logs <pod-name> -f

# Check resource usage
kubectl top pods -l app=attendance-management

# Verify configuration
kubectl get configmap attendance-management-config -o yaml
kubectl get secret attendance-management-secrets -o yaml
```

## Production Considerations

1. **Database**: Use managed PostgreSQL service
2. **Secrets**: Use external secret management (Azure Key Vault, AWS Secrets Manager)
3. **Monitoring**: Add Prometheus metrics and Grafana dashboards
4. **Backup**: Configure database backups
5. **CI/CD**: Automate deployment with GitOps