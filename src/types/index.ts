export interface User {
  Username: string
  Password: string
  AccessKeyID: string | null
  AccessKeySecret: string | null
  Region: string | null
  CollectorOn: boolean
}

export interface Metric {
  metricTime: string
  instanceID: string
  cpu: number
  network: number
  memory: number
  username: string
}

export interface PredictedMetric {
  metrictime: string
  instanceid: string
  cpu: number
  network: number
  memory: number
  username: string
}

export interface Log {
  eventTime: string
  errorCode: string
  errorMessage: string
  serviceName: string
  eventName: string
  username: string
  explanation: string
  errorExplained: boolean
}

export type WsMetricsMessage = {
  type: 'metrics'
  msg: Metric
}

export type WsPredictedMetricsMessage = {
  type: 'predicted_metrics'
  msg: PredictedMetric
}

export type WsLogsMessage = {
  type: 'logs'
  msg: Log
}

export type WsMessage = WsMetricsMessage | WsPredictedMetricsMessage | WsLogsMessage

export interface LogStat {
  column: string
  aggvalue: string
}

export type Duration = 1 | 3 | 6 | 12 | 24
