# Azure Setup Guide

## Prerequisites
- Azure Subscription
- Azure CLI (`az` command)
- Node.js 18+ and npm

## Steps to Setup Azure Environment

### 1. Create Resource Group
```bash
az group create --name realreview-rg --location eastasia
```

### 2. Create Static Web App (Frontend)
```bash
az staticwebapp create \
  --name realreview-app \
  --resource-group realreview-rg \
  --source https://github.com/YOUR_USERNAME/realreview \
  --branch main \
  --location eastasia \
  --token YOUR_GITHUB_TOKEN
```

### 3. Setup Environment Variables
Create `.env.local`:
```
NEXT_PUBLIC_COPILOT_API_KEY=your_key
DCINSIDE_API_ENDPOINT=...
SEARCH_API_KEY=...
NEXT_PUBLIC_AZURE_STORAGE_ACCOUNT=...
AZURE_STORAGE_CONNECTION_STRING=...
```

### 4. Configure GitHub Actions
Add these secrets to your GitHub repository:
- `AZURE_STATIC_WEB_APPS_TOKEN_*`
- `NEXT_PUBLIC_COPILOT_API_KEY`
- `SEARCH_API_KEY`

### 5. Deploy
Push to `main` branch - GitHub Actions will automatically deploy to Static Web Apps.

## Local Testing
```bash
npm run dev    # Start dev server at localhost:3000
npm run build  # Build for production
npm start      # Run production build
```

## Monitoring
- Azure Portal: View app health and logs
- Application Insights: Monitor performance metrics
