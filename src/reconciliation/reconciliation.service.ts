import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DeliveryGateway, DeviceReport, DeviceState, DeviceStateRepository } from '../common/domain';

export const DEVICE_STATE_REPOSITORY = 'DEVICE_STATE_REPOSITORY';
export const DELIVERY_GATEWAY = 'DELIVERY_GATEWAY';

@Injectable()
export class ReconciliationService {
  private readonly logger = new Logger(ReconciliationService.name);
  private readonly locks = new Map<string, Promise<void>>();

  constructor(
    @Inject(DEVICE_STATE_REPOSITORY) private readonly repository: DeviceStateRepository,
    @Inject(DELIVERY_GATEWAY) private readonly delivery: DeliveryGateway
  ) {}

  async processReport(report: DeviceReport): Promise<DeviceState> {
    return this.withDeviceLock(report.tenantId, report.deviceId, async () => {
      let state = await this.repository.get(report.tenantId, report.deviceId);
      if (!state) {
        state = { tenantId: report.tenantId, deviceId: report.deviceId, desiredVersion: 0, deliveryStatus: 'PENDING', deliveryAttempt: 0, updatedAt: new Date().toISOString() };
      }
      if (state.lastReportedAt && report.reportedAt <= state.lastReportedAt) {
        this.logger.debug(`ignored stale report tenant=${report.tenantId} device=${report.deviceId}`);
        return state;
      }
      state.reportedVersion = report.configurationVersion;
      state.lastReportedAt = report.reportedAt;
      await this.repository.save(state);
      return this.reconcileLocked(state);
    });
  }

  async setDesiredVersion(tenantId: string, deviceId: string, desiredVersion: number): Promise<DeviceState> {
    return this.withDeviceLock(tenantId, deviceId, async () => {
      const state = await this.repository.setDesiredVersion(tenantId, deviceId, desiredVersion);
      return state.reportedVersion === undefined || state.reportedVersion === desiredVersion
        ? state
        : this.reconcileLocked(state);
    });
  }

  async reconcile(tenantId: string, deviceId: string): Promise<DeviceState> {
    return this.withDeviceLock(tenantId, deviceId, async () => {
      const state = await this.repository.get(tenantId, deviceId);
      if (!state) throw new NotFoundException('Device state not found');
      return this.reconcileLocked(state);
    });
  }

  async getState(tenantId: string, deviceId: string): Promise<DeviceState> {
    const state = await this.repository.get(tenantId, deviceId);
    if (!state) throw new NotFoundException('Device state not found');
    return state;
  }

  private async reconcileLocked(state: DeviceState): Promise<DeviceState> {
    if (state.reportedVersion === state.desiredVersion) {
      state.deliveryStatus = 'SYNCHRONIZED';
      state.lastError = undefined;
      await this.repository.save(state);
      return state;
    }
    const attempt = state.deliveryAttempt + 1;
    const idempotencyKey = `${state.tenantId}:${state.deviceId}:${state.desiredVersion}`;
    state.deliveryAttempt = attempt;
    state.lastDeliveryId = idempotencyKey;
    state.deliveryStatus = 'PENDING';
    await this.repository.save(state);
    const result = await this.delivery.deliver({ tenantId: state.tenantId, deviceId: state.deviceId, desiredVersion: state.desiredVersion, idempotencyKey });
    state.deliveryStatus = result.outcome === 'DELIVERED' ? 'DELIVERED' : result.outcome === 'FAILED' ? 'FAILED' : 'PENDING';
    state.lastError = result.error;
    state.updatedAt = new Date().toISOString();
    await this.repository.save(state);
    this.logger.log(`reconciliation ${state.deliveryStatus.toLowerCase()} tenant=${state.tenantId} device=${state.deviceId} version=${state.desiredVersion} attempt=${attempt}`);
    return state;
  }

  private async withDeviceLock<T>(tenantId: string, deviceId: string, operation: () => Promise<T>): Promise<T> {
    const key = `${tenantId}\u0000${deviceId}`;
    const previous = this.locks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>(resolve => { release = resolve; });
    const queued = previous.then(() => current);
    this.locks.set(key, queued);
    await previous;
    try { return await operation(); } finally { release(); if (this.locks.get(key) === queued) this.locks.delete(key); }
  }
}
