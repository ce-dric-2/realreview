using './main.bicep'

param location = 'japaneast'
param appServiceName = 'realreview-app-39784'
param appServicePlanName = 'realreview-plan'
param acrName = 'rrvacr39745'
param redisCacheName = 'realreview-redis'
param enableRedis = false
param appInsightsName = 'realreview-insights'
param enableAppInsights = true
