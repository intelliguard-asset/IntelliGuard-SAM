# IntelliGuard API Deployment Guide

## Prerequisites

- Oracle Cloud instance (Ubuntu/Debian recommended)
- Docker and Docker Compose installed
- Cloudflare account with your domain
- SSH access to your Oracle instance

## Step 1: Prepare Oracle Cloud Instance

SSH into your Oracle instance:
```bash
ssh ubuntu@your-oracle-ip
```

Install Docker:
```bash
# Update packages
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install docker-compose -y

# Add your user to docker group
sudo usermod -aG docker $USER
newgrp docker
```

## Step 2: Deploy the Application

Clone your repository:
```bash
git clone https://github.com/ngdtam/IntelliGuard-Capstone.git
cd IntelliGuard-Capstone/backend
git checkout dev
```

Create environment file:
```bash
cp .env.example .env
nano .env
# Set POSTGRES_PASSWORD=your_secure_password
```

Build and start containers:
```bash
docker-compose up -d --build
```

Check if running:
```bash
docker-compose ps
docker-compose logs -f api
```

## Step 3: Setup Cloudflare Tunnel

Install cloudflared on your Oracle instance:
```bash
# Download cloudflared
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb

# Authenticate
cloudflared tunnel login
```

Create a tunnel:
```bash
# Create tunnel
cloudflared tunnel create intelliguard-api

# Note the tunnel ID from output
```

Create tunnel configuration:
```bash
nano ~/.cloudflared/config.yml
```

Add this configuration:
```yaml
tunnel: YOUR_TUNNEL_ID
credentials-file: /home/ubuntu/.cloudflared/YOUR_TUNNEL_ID.json

ingress:
  - hostname: api.yourdomain.com
    service: http://localhost:5000
  - service: http_status:404
```

Create DNS record in Cloudflare:
```bash
cloudflared tunnel route dns intelliguard-api api.yourdomain.com
```

Run the tunnel as a service:
```bash
sudo cloudflared service install
sudo systemctl start cloudflared
sudo systemctl enable cloudflared
```

## Step 4: Verify Deployment

Test locally on the instance:
```bash
curl http://localhost:5000/api/health
```

Test from your domain:
```bash
curl https://api.yourdomain.com/api/health
```

You should see:
```json
{
  "status": "healthy",
  "message": "IntelliGuard API is running",
  "database": "connected",
  "timestamp": "..."
}
```

## Updating the Application

When you push new code:

```bash
# On Oracle instance
cd IntelliGuard-Capstone/backend
git pull origin dev
docker-compose down
docker-compose up -d --build
```

## Useful Commands

```bash
# View logs
docker-compose logs -f api

# Restart services
docker-compose restart

# Stop services
docker-compose down

# Check tunnel status
sudo systemctl status cloudflared

# View tunnel logs
sudo journalctl -u cloudflared -f
```

## Security Notes

- Cloudflare Tunnel provides automatic HTTPS
- No need to open ports in Oracle firewall (tunnel handles it)
- Database is only accessible within Docker network
- Change default passwords in production

## Team Access

Share with your team:
- API Base URL: `https://api.yourdomain.com`
- Health Check: `https://api.yourdomain.com/api/health`
- Assets Endpoint: `https://api.yourdomain.com/api/assets`
- Agent Polling: `https://api.yourdomain.com/api/agents/{agentId}/commands`
