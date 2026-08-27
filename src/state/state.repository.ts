import { Injectable } from '@nestjs/common';
import { DeviceState, DeviceStateRepository } from '../common/domain';

@Injectable()
export class InMemoryDeviceStateRepository implements DeviceStateRepository {
  private readonly states = new Map<string, DeviceState>();

  async get(tenantId: string, deviceId: string): Promise<DeviceState | undefined> {
    const state = this.states.get(this.key(tenantId, deviceId));
    return state ? { ...state } : undefined;
  }

  async save(state: DeviceState): Promise<void> {
    this.states.set(this.key(state.tenantId, state.deviceId), { ...state });
  }

  async setDesiredVersion(tenantId: string, deviceId: string, desiredVersion: number): Promise<DeviceState> {
    const existing = await this.get(tenantId, deviceId);
    const state: DeviceState = existing ?? {
      tenantId, deviceId, desiredVersion, deliveryStatus: 'PENDING', deliveryAttempt: 0, updatedAt: new Date().toISOString()
    };
    state.desiredVersion = desiredVersion;
    state.deliveryStatus = state.reportedVersion === desiredVersion ? 'SYNCHRONIZED' : 'PENDING';
    state.lastError = undefined;
    state.updatedAt = new Date().toISOString();
    await this.save(state);
    return state;
  }

  private key(tenantId: string, deviceId: string): string {
    return `${tenantId}\u0000${deviceId}`;
  }
}
