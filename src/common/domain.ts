export type DeliveryStatus = 'SYNCHRONIZED' | 'DELIVERED' | 'PENDING' | 'FAILED';

export interface DeviceReport {
  tenantId: string;
  deviceId: string;
  configurationVersion: number;
  reportedAt: string;
}

export interface DeviceState {
  tenantId: string;
  deviceId: string;
  desiredVersion: number;
  reportedVersion?: number;
  lastReportedAt?: string;
  deliveryStatus: DeliveryStatus;
  deliveryAttempt: number;
  lastDeliveryId?: string;
  lastError?: string;
  updatedAt: string;
}

export interface DeliveryResult {
  outcome: 'DELIVERED' | 'FAILED' | 'UNKNOWN';
  error?: string;
}

export interface DeliveryGateway {
  deliver(input: { tenantId: string; deviceId: string; desiredVersion: number; idempotencyKey: string }): Promise<DeliveryResult>;
}

export interface DeviceStateRepository {
  get(tenantId: string, deviceId: string): Promise<DeviceState | undefined>;
  save(state: DeviceState): Promise<void>;
  setDesiredVersion(tenantId: string, deviceId: string, desiredVersion: number): Promise<DeviceState>;
}
