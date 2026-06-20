using './main.bicep'

param location = 'koreacentral'
param appServiceName = 'realreview-app'
param appServicePlanName = 'realreview-plan'
param acrName = 'rrvacr'
param redisCacheName = 'realreview-redis'
param enableRedis = true
param appInsightsName = 'realreview-insights'
param enableAppInsights = true
