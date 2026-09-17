https://roadmap.sh/projects/dockerized-service-deployment


# Dockerized Node.js Service with GitHub Actions

## 📌 Project Overview

This project demonstrates how to **dockerize a Node.js application and deploy it automatically to a remote Linux server using GitHub Actions**.

The application contains:

* A public `/` route
* A protected `/secret` route using Basic Authentication
* Environment-based secret configuration
* Docker containerization
* Remote Linux server deployment
* Container registry integration
* GitHub Actions CI/CD
* GitHub Secrets for sensitive information

This project is designed for an **Intermediate DevOps Engineer** and demonstrates a practical CI/CD workflow.

---

# 🎯 Project Goal

The objective is to build a complete deployment pipeline:

```text
Developer
   |
   v
GitHub Repository
   |
   v
GitHub Actions
   |
   +---- Build Node.js Application
   |
   +---- Build Docker Image
   |
   +---- Push Docker Image
   |       |
   |       v
   |   Container Registry
   |
   +---- SSH to Remote Server
           |
           v
      Pull Docker Image
           |
           v
      Stop Old Container
           |
           v
      Start New Container
           |
           v
      Running Application
```

---

# 🛠️ Technologies Used

| Technology                | Purpose                              |
| ------------------------- | ------------------------------------ |
| Node.js                   | Application runtime                  |
| Express.js                | Web framework                        |
| Basic Auth                | Protect `/secret`                    |
| dotenv                    | Environment variables                |
| Docker                    | Application containerization         |
| GitHub                    | Source code management               |
| GitHub Actions            | CI/CD                                |
| GitHub Container Registry | Docker image registry                |
| Linux                     | Remote deployment server             |
| SSH                       | Secure server access                 |
| Docker Compose            | Optional deployment improvement      |
| Nginx                     | Optional reverse proxy               |
| Terraform                 | Optional infrastructure provisioning |
| Ansible                   | Optional configuration management    |

---

# 🏗️ Project Architecture

```text
                    Developer
                        |
                        v
                +---------------+
                |    GitHub      |
                |  Repository    |
                +-------+-------+
                        |
                        | Push
                        v
                +---------------+
                | GitHub Actions |
                +-------+-------+
                        |
             +----------+----------+
             |                     |
             v                     v
       Build Docker          Run Tests
          Image
             |
             v
    +--------------------+
    | Container Registry  |
    |       GHCR          |
    +---------+----------+
              |
              | docker pull
              v
    +----------------------+
    | Remote Linux Server  |
    |                      |
    | Docker               |
    |                      |
    | nodejs-app           |
    |       |              |
    |       v              |
    |    Node.js           |
    |       |              |
    |       v              |
    |    Port 3000         |
    +----------+-----------+
               |
               v
             Users
```

---

# 📁 Project Structure

```text
nodejsdockerdevops/
│
├── app/
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   └── .env.example
│
├── Dockerfile
├── .dockerignore
├── .gitignore
│
├── .github/
│   └── workflows/
│       └── deploy.yml
│
└── README.md
```

Important:

```text
.env
```

must **never be committed to GitHub**.

---

# Part 1 — Create Node.js Service

## 1. Create Project Directory

```bash
mkdir nodejsdockerdevops
cd nodejsdockerdevops

mkdir app
cd app
```

Initialize Node.js:

```bash
npm init -y
```

Install dependencies:

```bash
npm install express dotenv
```

For development/testing:

```bash
npm install --save-dev
```

---

# 2. Create server.js

Create:

```bash
nano server.js
```

Add:

```javascript
require("dotenv").config();

const express = require("express");

const app = express();

const PORT = process.env.PORT || 3000;

const SECRET_MESSAGE =
  process.env.SECRET_MESSAGE || "Default secret message";

const USERNAME =
  process.env.USERNAME || "admin";

const PASSWORD =
  process.env.PASSWORD || "password";

function basicAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Secret Area"');

    return res.status(401).send("Authentication required");
  }

  const encodedCredentials = authHeader.split(" ")[1];

  const decodedCredentials =
    Buffer.from(encodedCredentials, "base64").toString("utf-8");

  const separatorIndex = decodedCredentials.indexOf(":");

  const username =
    decodedCredentials.substring(0, separatorIndex);

  const password =
    decodedCredentials.substring(separatorIndex + 1);

  if (username !== USERNAME || password !== PASSWORD) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Secret Area"');

    return res.status(401).send("Invalid username or password");
  }

  next();
}

app.get("/", (req, res) => {
  res.send("Hello, world!");
});

app.get("/secret", basicAuth, (req, res) => {
  res.send(SECRET_MESSAGE);
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "UP"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Node.js service running on port ${PORT}`);
});
```

---

# 3. Create Environment File

Inside the `app` directory:

```bash
nano .env
```

Example:

```env
PORT=3000
SECRET_MESSAGE=This is a protected secret message
USERNAME=admin
PASSWORD=StrongPassword123
```

### ⚠️ Important

Never commit this file:

```text
.env
```

It contains sensitive information.

---

# 4. Create .env.example

Create:

```bash
nano .env.example
```

Add:

```env
PORT=3000
SECRET_MESSAGE=change-me
USERNAME=change-me
PASSWORD=change-me
```

The example file is safe to commit because it contains no real secrets.

---

# 5. Test Node.js Application Locally

From the `app` directory:

```bash
npm install
```

Start application:

```bash
node server.js
```

Expected:

```text
Node.js service running on port 3000
```

Test:

```bash
curl http://localhost:3000/
```

Expected:

```text
Hello, world!
```

---

# 6. Test Health Endpoint

```bash
curl http://localhost:3000/health
```

Expected:

```json
{
  "status": "UP"
}
```

---

# 7. Test Protected Endpoint

Run:

```bash
curl http://localhost:3000/secret
```

Expected:

```text
Authentication required
```

Test with credentials:

```bash
curl -u admin:StrongPassword123 http://localhost:3000/secret
```

Expected:

```text
This is a protected secret message
```

Test incorrect credentials:

```bash
curl -u admin:wrongpassword http://localhost:3000/secret
```

Expected:

```text
Invalid username or password
```

---

# Part 2 — Dockerize the Application

## 8. Create Dockerfile

Go to the repository root:

```bash
cd ..
```

Create:

```bash
nano Dockerfile
```

Use:

```dockerfile
FROM node:22-alpine

WORKDIR /app

COPY app/package*.json ./

RUN npm ci --omit=dev

COPY app/ .

EXPOSE 3000

USER node

CMD ["node", "server.js"]
```

---

# Dockerfile Explanation

### FROM

```dockerfile
FROM node:22-alpine
```

Uses a lightweight Node.js Alpine image.

### WORKDIR

```dockerfile
WORKDIR /app
```

Sets the application working directory.

### COPY package files

```dockerfile
COPY app/package*.json ./
```

Copies dependency files first.

This improves Docker layer caching.

### Install dependencies

```dockerfile
RUN npm ci --omit=dev
```

Installs production dependencies.

### Copy application

```dockerfile
COPY app/ .
```

Copies the Node.js application.

### EXPOSE

```dockerfile
EXPOSE 3000
```

Documents the application's listening port.

### USER

```dockerfile
USER node
```

Runs the application as a non-root user.

### CMD

```dockerfile
CMD ["node", "server.js"]
```

Starts the application.

---

# 9. Create .dockerignore

Create:

```bash
nano .dockerignore
```

Add:

```text
node_modules
npm-debug.log
.git
.github
.env
.gitignore
README.md
```

The important line is:

```text
.env
```

This prevents the local environment file from being copied into the Docker build context.

---

# 10. Verify .env Is Not Included

Build the image:

```bash
docker build -t nodejs-docker-service .
```

Check the image:

```bash
docker images
```

Run:

```bash
docker run --rm nodejs-docker-service
```

The application should start.

---

# 11. Run Docker Container

Because the application listens on port 3000:

```bash
docker run -d \
  --name nodejs-app \
  -p 3000:3000 \
  --env-file app/.env \
  nodejs-docker-service
```

Check:

```bash
docker ps
```

Test:

```bash
curl http://localhost:3000/
```

Expected:

```text
Hello, world!
```

---

# 12. Test Secret Route

```bash
curl -u admin:StrongPassword123 \
http://localhost:3000/secret
```

Expected:

```text
This is a protected secret message
```

---

# 13. Check Container Logs

```bash
docker logs nodejs-app
```

Follow logs:

```bash
docker logs -f nodejs-app
```

---

# 14. Check Container Environment

```bash
docker exec nodejs-app env
```

You should see the environment variables supplied with:

```bash
--env-file app/.env
```

The `.env` file itself is **not copied into the image**.

This is an important distinction:

```text
.env file
     |
     | docker run --env-file
     v
Container Environment
```

instead of:

```text
.env
  |
  | COPY
  v
Docker Image
```

---

# Part 3 — Setup Remote Linux Server

You can use:

* AWS EC2
* DigitalOcean Droplet
* Azure VM
* Any Linux VPS
* Existing Linux server

Example architecture:

```text
Internet
    |
    v
Remote Linux Server
    |
    +-- Docker
    |
    +-- Node.js Container
    |
    +-- Port 3000
```

---

# 15. Connect to Remote Server

Example:

```bash
ssh -i devops-key.pem ubuntu@<SERVER_IP>
```

For Amazon Linux:

```bash
ssh -i devops-key.pem ec2-user@<SERVER_IP>
```

---

# 16. Update Linux Server

Ubuntu/Debian:

```bash
sudo apt update
sudo apt upgrade -y
```

Amazon Linux:

```bash
sudo dnf update -y
```

---

# 17. Install Docker

Ubuntu:

```bash
sudo apt install docker.io -y
```

Start Docker:

```bash
sudo systemctl enable --now docker
```

Check:

```bash
sudo systemctl status docker
```

Verify:

```bash
docker --version
```

---

# 18. Allow Docker Without sudo

Ubuntu example:

```bash
sudo usermod -aG docker $USER
```

Log out:

```bash
exit
```

Log back in:

```bash
ssh -i devops-key.pem ubuntu@<SERVER_IP>
```

Test:

```bash
docker ps
```

---

# 19. Configure Firewall / Security Group

Allow:

```text
SSH       22
HTTP      80
HTTPS     443
```

For direct testing you can temporarily allow:

```text
TCP 3000
```

Example:

```text
Port 3000
Source: Your IP
```

For production, prefer:

```text
Internet
   |
   v
Nginx :443
   |
   v
Docker :3000
```

instead of exposing port 3000 publicly.

---

# Part 4 — Container Registry

The CI/CD pipeline needs somewhere to store Docker images.

For this project, GitHub Container Registry (GHCR) can be used.

Example image:

```text
ghcr.io/YOUR_GITHUB_USERNAME/nodejs-docker-service
```

For example:

```text
ghcr.io/sravanreddy8413/nodejs-docker-service
```

---

# 20. GitHub Repository

Create a repository:

```text
nodejsdockerdevops
```

Initialize Git:

```bash
git init
```

Add remote:

```bash
git remote add origin https://github.com/YOUR_USERNAME/nodejsdockerdevops.git
```

Check:

```bash
git remote -v
```

---

# 21. Create .gitignore

Create:

```bash
nano .gitignore
```

Add:

```text
node_modules/
.env
*.log
.DS_Store
```

Verify:

```bash
git status
```

Make sure `.env` does not appear as a file to commit.

---

# 🔐 Secrets Management

Sensitive values should not be stored directly in:

```text
Dockerfile
GitHub workflow
Git repository
README.md
```

Use:

```text
GitHub Secrets
```

for CI/CD credentials.

Typical secrets:

```text
SERVER_HOST
SERVER_USER
SSH_PRIVATE_KEY
APP_USERNAME
APP_PASSWORD
SECRET_MESSAGE
```

For production, prefer a dedicated secrets manager such as a cloud secrets service or Vault rather than putting application secrets directly into source control.

---

# 22. GitHub Actions Workflow

Create:

```bash
mkdir -p .github/workflows
nano .github/workflows/deploy.yml
```

Example workflow:

```yaml
name: Build and Deploy Dockerized Node.js Service

on:
  push:
    branches:
      - main

permissions:
  contents: read
  packages: write

env:
  IMAGE_NAME: ghcr.io/${{ github.repository_owner }}/nodejs-docker-service

jobs:

  build:
    name: Build and Push Docker Image
    runs-on: ubuntu-latest

    steps:

      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Log in to GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build Docker image
        run: |
          docker build \
            -t $IMAGE_NAME:${{ github.sha }} \
            -t $IMAGE_NAME:latest \
            .

      - name: Push Docker image
        run: |
          docker push $IMAGE_NAME:${{ github.sha }}
          docker push $IMAGE_NAME:latest

  deploy:
    name: Deploy to Server
    needs: build
    runs-on: ubuntu-latest

    steps:

      - name: Deploy using SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            docker pull ghcr.io/${{ github.repository_owner }}/nodejs-docker-service:latest

            docker stop nodejs-app || true
            docker rm nodejs-app || true

            docker run -d \
              --name nodejs-app \
              --restart unless-stopped \
              -p 3000:3000 \
              -e PORT=3000 \
              -e SECRET_MESSAGE="${{ secrets.SECRET_MESSAGE }}" \
              -e USERNAME="${{ secrets.APP_USERNAME }}" \
              -e PASSWORD="${{ secrets.APP_PASSWORD }}" \
              ghcr.io/${{ github.repository_owner }}/nodejs-docker-service:latest

            docker image prune -f
```

> The exact third-party action versions should be reviewed periodically and pinned according to your organization's security policy. For a production pipeline, consider pinning actions to trusted commit SHAs.

---

# 🔄 CI/CD Pipeline Explanation

The workflow performs:

```text
git push
   |
   v
GitHub
   |
   v
GitHub Actions
   |
   v
Checkout Source
   |
   v
Docker Build
   |
   v
GHCR Login
   |
   v
Push Docker Image
   |
   v
SSH Remote Server
   |
   v
docker pull
   |
   v
Stop Old Container
   |
   v
Start New Container
   |
   v
Application Running
```

---

# 23. GitHub Secrets Configuration

Go to:

```text
GitHub Repository
      ↓
Settings
      ↓
Secrets and variables
      ↓
Actions
      ↓
New repository secret
```

Create:

```text
SERVER_HOST
```

Value:

```text
<REMOTE_SERVER_IP>
```

Create:

```text
SERVER_USER
```

Example:

```text
ubuntu
```

Create:

```text
SSH_PRIVATE_KEY
```

Paste the complete private key.

Example format:

```text
-----BEGIN OPENSSH PRIVATE KEY-----
...
...
-----END OPENSSH PRIVATE KEY-----
```

Also create:

```text
APP_USERNAME
```

```text
APP_PASSWORD
```

```text
SECRET_MESSAGE
```

Never print these secrets in workflow logs.

---

# 24. GitHub Container Registry Authentication

The workflow uses:

```yaml
password: ${{ secrets.GITHUB_TOKEN }}
```

The token is provided by GitHub Actions for the workflow.

The workflow has:

```yaml
permissions:
  packages: write
```

This allows the workflow to publish the container package.

---

# 25. Push Project to GitHub

Check files:

```bash
git status
```

Add:

```bash
git add .
```

Commit:

```bash
git commit -m "Dockerize Node.js service and add CI/CD"
```

Push:

```bash
git branch -M main
git push -u origin main
```

---

# 26. Monitor GitHub Actions

Open:

```text
GitHub Repository
      ↓
Actions
```

You should see:

```text
Build and Deploy Dockerized Node.js Service
```

Pipeline stages:

```text
Build and Push Docker Image
              |
              v
           Deploy
```

---

# 27. Verify Docker Image

On the remote server:

```bash
docker images
```

You should see:

```text
ghcr.io/<username>/nodejs-docker-service
```

Check:

```bash
docker ps
```

Expected:

```text
CONTAINER ID
IMAGE
COMMAND
STATUS
PORTS
NAMES
```

---

# 28. Test Application Remotely

From your local machine:

```bash
curl http://<SERVER_IP>:3000/
```

Expected:

```text
Hello, world!
```

Health:

```bash
curl http://<SERVER_IP>:3000/health
```

Expected:

```json
{
  "status": "UP"
}
```

Secret:

```bash
curl -u admin:YOUR_PASSWORD \
http://<SERVER_IP>:3000/secret
```

Expected:

```text
This is a protected secret message
```

---

# 🔎 Useful Docker Commands

List containers:

```bash
docker ps
```

All containers:

```bash
docker ps -a
```

Images:

```bash
docker images
```

Logs:

```bash
docker logs nodejs-app
```

Follow logs:

```bash
docker logs -f nodejs-app
```

Inspect container:

```bash
docker inspect nodejs-app
```

Enter container:

```bash
docker exec -it nodejs-app sh
```

Stop:

```bash
docker stop nodejs-app
```

Remove:

```bash
docker rm nodejs-app
```

Pull latest image:

```bash
docker pull ghcr.io/<username>/nodejs-docker-service:latest
```

---

# 🧪 Testing Strategy

## Test 1 — Public Route

```bash
curl http://localhost:3000/
```

Expected:

```text
Hello, world!
```

## Test 2 — Health

```bash
curl http://localhost:3000/health
```

Expected HTTP status:

```text
200
```

## Test 3 — Authentication Required

```bash
curl http://localhost:3000/secret
```

Expected:

```text
Authentication required
```

## Test 4 — Correct Authentication

```bash
curl -u admin:StrongPassword123 \
http://localhost:3000/secret
```

Expected:

```text
This is a protected secret message
```

## Test 5 — Incorrect Authentication

```bash
curl -u admin:wrong \
http://localhost:3000/secret
```

Expected HTTP status:

```text
401
```

## Test 6 — Docker Restart

```bash
docker restart nodejs-app
```

Test again:

```bash
curl http://localhost:3000/
```

## Test 7 — CI/CD

Make a change:

```bash
echo "CI/CD test" >> test.txt
```

Commit:

```bash
git add .
git commit -m "Test CI/CD pipeline"
git push
```

GitHub Actions should automatically:

```text
Build
   ↓
Push
   ↓
Deploy
   ↓
Restart Application
```

---

# 🔐 Security Best Practices

## Never commit .env

Bad:

```text
.env
```

inside Git.

Good:

```text
.env.example
```

with placeholder values.

---

## Never hard-code passwords

Bad:

```javascript
const password = "MyPassword123";
```

Good:

```javascript
const password = process.env.PASSWORD;
```

---

## Do not run application as root

Dockerfile uses:

```dockerfile
USER node
```

This follows the least-privilege principle.

---

## Protect SSH

Use:

```text
SSH Keys
```

instead of passwords.

Restrict port 22 to trusted IP ranges where practical.

---

# 🌐 Optional Nginx Reverse Proxy

Instead of:

```text
Internet
   |
   v
:3000
```

use:

```text
Internet
   |
   v
Nginx :80/:443
   |
   v
Docker :3000
```

Install Nginx:

```bash
sudo apt update
sudo apt install nginx -y
```

Create configuration:

```bash
sudo nano /etc/nginx/sites-available/nodejs-app
```

Example:

```nginx
server {
    listen 80;

    server_name example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;

        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable:

```bash
sudo ln -s /etc/nginx/sites-available/nodejs-app \
/etc/nginx/sites-enabled/nodejs-app
```

Test:

```bash
sudo nginx -t
```

Restart:

```bash
sudo systemctl restart nginx
```

Now:

```text
User
 |
 v
Nginx :80
 |
 v
Docker Container :3000
 |
 v
Node.js
```

---

# 🔒 HTTPS

For a real deployment, use HTTPS.

Architecture:

```text
Internet
   |
   v
HTTPS :443
   |
   v
Nginx
   |
   v
Docker
   |
   v
Node.js :3000
```

A certificate can be obtained using a trusted certificate authority such as Let's Encrypt.

---

# 🚀 Production Improvement — Docker Compose

Instead of a long `docker run` command, use Compose.

Example:

```yaml
services:

  nodejs-app:
    image: ghcr.io/your-user/nodejs-docker-service:latest

    container_name: nodejs-app

    restart: unless-stopped

    ports:
      - "3000:3000"

    environment:
      PORT: 3000
      SECRET_MESSAGE: ${SECRET_MESSAGE}
      USERNAME: ${USERNAME}
      PASSWORD: ${PASSWORD}
```

Then:

```bash
docker compose pull
docker compose up -d
```

---

# 🚀 Production Deployment Strategy

A more production-oriented architecture can be:

```text
                  Internet
                     |
                     v
              Load Balancer
                     |
                     v
                 Nginx
                     |
          +----------+----------+
          |                     |
          v                     v
     Docker App 1          Docker App 2
          |                     |
          +----------+----------+
                     |
                     v
              External Services
```

For larger environments:

```text
GitHub
   |
   v
GitHub Actions
   |
   v
Container Registry
   |
   v
ECS / Kubernetes / EKS
   |
   +---- Load Balancer
   |
   +---- Multiple Containers
   |
   +---- Monitoring
   |
   +---- Logging
```

---

# 📊 Monitoring

For production deployments, add:

```text
Prometheus
Grafana
Node Exporter
cAdvisor
```

Example:

```text
Node.js
   |
Docker
   |
cAdvisor
   |
Prometheus
   |
Grafana
```

Monitor:

* CPU
* Memory
* Disk
* Container restarts
* HTTP response status
* Application availability
* Request latency

---

# 📝 Logging

Application logs:

```bash
docker logs nodejs-app
```

For larger environments consider:

```text
Docker
  |
  v
Loki
  |
  v
Grafana
```

or a centralized logging platform.

---

# 🩺 Health Checks

A Docker health check can be added to the image:

```dockerfile
HEALTHCHECK --interval=30s \
            --timeout=5s \
            --start-period=10s \
            --retries=3 \
            CMD wget -qO- http://127.0.0.1:3000/health || exit 1
```

This allows Docker to evaluate application health.

---

# 🔄 Blue-Green Deployment — Advanced

Current deployment:

```text
Old Container
      |
      v
Stop
      |
      v
New Container
```

Potential issue:

```text
Downtime
```

A blue-green strategy can instead use:

```text
             Nginx
               |
        +------+------+
        |             |
        v             v
      BLUE          GREEN
      v1              v2
```

Deploy the new version to Green, test it, then switch traffic.

This reduces deployment downtime.

---

# 🧩 Optional Terraform

Terraform can provision:

```text
VPC / Network
     |
     +-- Server
     |
     +-- Firewall
     |
     +-- SSH Key
```

Then Ansible can configure:

```text
Docker
Nginx
Application configuration
Monitoring
```

A complete infrastructure pipeline can become:

```text
Terraform
    |
    v
Cloud Infrastructure
    |
    v
Ansible
    |
    v
Docker
    |
    v
GitHub Actions
    |
    v
Application Deployment
```

---

# 🔁 Complete DevOps Workflow

```text
Developer
    |
    | git push
    v
GitHub
    |
    v
GitHub Actions
    |
    +--> Test
    |
    +--> Docker Build
    |
    +--> Security Scan
    |
    +--> Push Image
    |
    v
GHCR
    |
    v
Remote Linux Server
    |
    +--> docker pull
    |
    +--> stop old container
    |
    +--> start new container
    |
    v
Nginx
    |
    v
Node.js Application
```

---

# 🧠 What You Learn

After completing this project, you should understand:

### Node.js

* Creating a Node.js service
* Express routes
* Environment variables
* Basic authentication
* Health endpoints

### Docker

* Dockerfile
* Docker image
* Docker container
* Port mapping
* Environment variables
* `.dockerignore`
* Container logs
* Image registry
* Container lifecycle

### Linux

* SSH
* Docker installation
* Linux services
* Firewall/security groups
* Application deployment

### GitHub

* Git repositories
* Git commits
* GitHub Secrets
* GitHub Actions
* Container Registry

### CI/CD

* Automated Docker builds
* Image publishing
* Remote deployment
* Deployment automation
* Secret management

---

# 🎯 Interview Questions

## 1. Why Dockerize a Node.js application?

Docker packages the application and its runtime dependencies into a portable container image, making deployments more consistent across environments.

---

## 2. Why should `.env` not be copied into the Docker image?

Because `.env` can contain passwords, tokens and other sensitive values.

Secrets should be supplied at runtime.

---

## 3. What is `.dockerignore`?

It prevents unnecessary or sensitive files from being sent to the Docker build context.

Example:

```text
.env
node_modules
.git
```

---

## 4. What is the difference between an image and a container?

An image is a packaged, immutable template.

A container is a running instance of an image.

```text
Image
  |
  +--> Container 1
  |
  +--> Container 2
```

---

## 5. Why use `0.0.0.0` in the Node.js application?

The container needs to listen on the container's network interfaces rather than only on localhost.

```javascript
app.listen(PORT, "0.0.0.0");
```

---

## 6. How do you pass secrets to Docker?

For example:

```bash
docker run \
  --env-file app/.env \
  nodejs-docker-service
```

or:

```bash
docker run \
  -e PASSWORD="$PASSWORD" \
  nodejs-docker-service
```

In production, use an appropriate secrets-management system.

---

## 7. What happens when you push code to main?

The GitHub Actions pipeline:

```text
Push
 |
 v
Build
 |
 v
Docker Image
 |
 v
Registry
 |
 v
Remote Server
 |
 v
Deployment
```

---

## 8. How do you rollback?

If images are tagged using immutable versions such as commit SHA:

```text
nodejs-docker-service:a1b2c3d
nodejs-docker-service:e4f5g6h
```

you can deploy a known previous image:

```bash
docker pull ghcr.io/user/nodejs-docker-service:<previous-sha>
```

This is safer than relying only on `latest`.

---

## 9. Why use image tags based on Git commit SHA?

A commit SHA provides a traceable relationship between:

```text
Git Commit
     |
     v
Docker Image
     |
     v
Deployment
```

It makes troubleshooting and rollback easier.

---

## 10. How would you improve this project for production?

I would consider:

* Immutable image tags
* Automated tests
* Image vulnerability scanning
* Non-root containers
* HTTPS
* Nginx/load balancer
* Centralized secrets
* Monitoring
* Centralized logging
* Health checks
* Blue-green or rolling deployments
* Automated rollback
* Terraform
* Ansible
* Kubernetes/EKS or ECS for larger workloads

---

# 🧪 Final Project Checklist

## Node.js

* [ ] Node.js application created
* [ ] `/` route works
* [ ] `/secret` route created
* [ ] Basic Auth implemented
* [ ] `/health` endpoint created
* [ ] `.env` created locally
* [ ] `.env.example` created

## Docker

* [ ] Dockerfile created
* [ ] `.dockerignore` created
* [ ] `.env` excluded
* [ ] Docker image builds
* [ ] Container starts
* [ ] Port 3000 works
* [ ] Secret endpoint works

## Linux Server

* [ ] Remote Linux server created
* [ ] SSH configured
* [ ] Docker installed
* [ ] Firewall configured
* [ ] Container can run remotely

## GitHub

* [ ] Repository created
* [ ] `.gitignore` configured
* [ ] Source code pushed
* [ ] GitHub Actions configured
* [ ] GitHub Secrets configured
* [ ] Container registry configured

## CI/CD

* [ ] Docker image builds automatically
* [ ] Image pushed to registry
* [ ] Remote server connects
* [ ] New image pulled
* [ ] Old container stopped
* [ ] New container started
* [ ] Application verified

---

# 📤 Push Final Project to GitHub

```bash
git add .
```

```bash
git commit -m "Add Dockerized Node.js CI/CD deployment"
```

```bash
git push origin main
```

Verify:

```bash
git status
```

Expected:

```text
nothing to commit, working tree clean
```

---

# 📌 GitHub Repository Description

Use:

```text
Dockerized Node.js service with GitHub Actions CI/CD, GHCR container registry, remote Linux deployment, Basic Auth, and secure environment-based configuration.
```

---

# 🏷️ Suggested GitHub Topics

```text
nodejs
docker
dockerfile
github-actions
cicd
devops
linux
express
container
ghcr
docker-deployment
automation
ssh
secrets-management
```

---

# 🏆 Final Architecture

```text
                         Developer
                             |
                             | git push
                             v
                     +---------------+
                     |    GitHub     |
                     +-------+-------+
                             |
                             v
                    +------------------+
                    | GitHub Actions   |
                    +--------+---------+
                             |
                 +-----------+-----------+
                 |                       |
                 v                       v
           Docker Build              Tests
                 |
                 v
        +--------------------+
        | GitHub Container    |
        | Registry (GHCR)     |
        +---------+-----------+
                  |
                  | docker pull
                  v
        +---------------------+
        | Remote Linux Server |
        |                     |
        |       Nginx         |
        |         |           |
        |         v           |
        |  Docker Container   |
        |         |           |
        |         v           |
        |    Node.js App      |
        |                     |
        +----------+----------+
                   |
                   v
                Users
```

---

# 🎓 Project Outcome

This project gives practical experience with a complete DevOps deployment workflow:

```text
Node.js
   +
Docker
   +
Linux
   +
GitHub
   +
GitHub Actions
   +
Container Registry
   +
SSH
   +
Secrets Management
   =
Automated Docker Deployment
```

The project can later be extended into a production-style platform using:

```text
Terraform
   +
Ansible
   +
Docker
   +
Nginx
   +
GitHub Actions
   +
Prometheus
   +
Grafana
   +
Centralized Logging
   +
AWS/EKS
```

This provides a strong foundation for progressing from an **intermediate Docker deployment project to a production-oriented DevOps CI/CD implementation**.
