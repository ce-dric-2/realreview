param location string = resourceGroup().location

@minLength(1)
@maxLength(64)
@description('Name of the App Service')
param appServiceName string = 'realreview-${uniqueString(resourceGroup().id)}'

@minLength(1)
@maxLength(64)
@description('Name of the App Service Plan')
param appServicePlanName string = 'realreview-plan-${uniqueString(resourceGroup().id)}'

@minLength(3)
@maxLength(24)
@description('Name of the Container Registry')
param acrName string = 'rrvacr${uniqueString(resourceGroup().id)}'

@minLength(1)
@maxLength(63)
@description('Name of the Azure Cache for Redis instance')
param redisCacheName string = 'realreview-redis-${uniqueString(resourceGroup().id)}'

@description('Enable Redis caching (set to false to skip)')
param enableRedis bool = true

@minLength(1)
@maxLength(260)
@description('Name of the Application Insights instance')
param appInsightsName string = 'realreview-insights-${uniqueString(resourceGroup().id)}'

@description('Enable Application Insights monitoring (set to false to skip)')
param enableAppInsights bool = true

// App Service Plan
resource appServicePlan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: appServicePlanName
  location: location
  sku: {
    name: 'B1'
    tier: 'Basic'
    capacity: 1
  }
  kind: 'linux'
  properties: {
    reserved: true
  }
}

// Container Registry
resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: acrName
  location: location
  sku: {
    name: 'Basic'
  }
  properties: {
    adminUserEnabled: true
    publicNetworkAccess: 'Enabled'
  }
}

// Azure Cache for Redis (optional)
resource redisCache 'Microsoft.Cache/redis@2023-08-01' = if (enableRedis) {
  name: redisCacheName
  location: location
  properties: {
    sku: {
      name: 'Basic'
      family: 'C'
      capacity: 0 // 250MB
    }
    enableNonSslPort: false
    minimumTlsVersion: '1.2'
    publicNetworkAccess: 'Enabled'
  }
}

// App Service (Web App)
resource appService 'Microsoft.Web/sites@2024-04-01' = {
  name: appServiceName
  location: location
  kind: 'app,linux,container'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'DOCKER|${acr.properties.loginServer}/realreview:latest'
      alwaysOn: true
      http20Enabled: true
      minTlsVersion: '1.2'
      appSettings: [
        {
          name: 'DOCKER_REGISTRY_SERVER_URL'
          value: 'https://${acr.properties.loginServer}'
        }
        {
          name: 'DOCKER_ENABLE_CI'
          value: 'true'
        }
        {
          name: 'WEBSITES_ENABLE_APP_SERVICE_STORAGE'
          value: 'false'
        }
        {
          name: 'PORT'
          value: '3000'
        }
        // GH_TOKEN must be set manually or via GitHub Actions
        {
          name: 'GH_TOKEN'
          value: ''
        }
        // Redis cache connection string (if enabled)
        {
          name: 'REDIS_URL'
          value: enableRedis ? 'redis://:${listKeys(redisCache.id, '2023-08-01').primaryKey}@${redisCache.properties.hostName}:${redisCache.properties.sslPort}?ssl=true' : ''
        }
        // Rate Limiting configuration (per-IP, per minute)
        {
          name: 'RATE_LIMIT_REQUESTS'
          value: '30'
        }
        {
          name: 'RATE_LIMIT_WINDOW_MS'
          value: '60000'
        }
        // Application Insights connection string (if enabled)
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: enableAppInsights ? appInsights.properties.ConnectionString : ''
        }
        {
          name: 'APPINSIGHTS_INSTRUMENTATIONKEY'
          value: enableAppInsights ? appInsights.properties.InstrumentationKey : ''
        }
        // NextAuth.js configuration (GitHub OAuth)
        // NEXTAUTH_URL: set to 'https://{appServiceHostname}' after deployment or via GitHub Actions
        // GITHUB_ID, GITHUB_SECRET, NEXTAUTH_SECRET must be set via GitHub Actions or Azure Portal
        {
          name: 'GITHUB_ID'
          value: ''
        }
        {
          name: 'GITHUB_SECRET'
          value: ''
        }
        {
          name: 'NEXTAUTH_SECRET'
          value: ''
        }
      ]
      connectionStrings: []
    }
    httpsOnly: true
    virtualNetworkSubnetId: ''
  }
}

// Grant ACR pull permissions to App Service managed identity
// NOTE: Skipped for restricted subscriptions - configure manually if needed
// resource acrPullRole 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
//   name: guid(acr.id, appService.id, 'AcrPull')
//   scope: acr
//   properties: {
//     roleDefinitionId: '/subscriptions/${subscription().subscriptionId}/providers/Microsoft.Authorization/roleDefinitions/7f951dda-4ed3-4680-a7ca-6e2dd690cf8e'
//     principalId: appService.identity.principalId
//     principalType: 'ServicePrincipal'
//   }
// }

// Application Insights for monitoring and telemetry
resource appInsights 'Microsoft.Insights/components@2020-02-02' = if (enableAppInsights) {
  name: appInsightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    RetentionInDays: 30
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

// Log Analytics Workspace (required for Application Insights)
resource logAnalyticsWorkspace 'Microsoft.OperationalInsights/workspaces@2022-10-01' = if (enableAppInsights) {
  name: 'realreview-logs-${uniqueString(resourceGroup().id)}'
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

// Outputs
output appServiceName string = appService.name
output appServiceUrl string = 'https://${appService.properties.defaultHostName}'
output acrName string = acr.name
output acrLoginServer string = acr.properties.loginServer
output appServiceIdentityPrincipalId string = appService.identity.principalId
output redisCacheName string = enableRedis ? redisCache.name : ''
output redisHostName string = enableRedis ? redisCache.properties.hostName : ''
output redisSslPort int = enableRedis ? redisCache.properties.sslPort : 0
output appInsightsInstrumentationKey string = enableAppInsights ? appInsights.properties.InstrumentationKey : ''
output appInsightsConnectionString string = enableAppInsights ? appInsights.properties.ConnectionString : ''
output logAnalyticsWorkspaceId string = enableAppInsights ? logAnalyticsWorkspace.id : ''
