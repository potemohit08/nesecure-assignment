import { NotFoundException } from '@nestjs/common';
import { DeliveryGateway, DeliveryResult, DeviceReport } from '../common/domain';
import { InMemoryDeviceStateRepository } from '../state/state.repository';
import { ReconciliationService } from './reconciliation.service';

class FakeDelivery implements DeliveryGateway {
  calls: Array<{ tenantId: string; deviceId: string; desiredVersion: number; idempotencyKey: string }> = [];
  next: DeliveryResult = { outcome: 'DELIVERED' };
  async deliver(input: { tenantId: string; deviceId: string; desiredVersion: number; idempotencyKey: string }): Promise<DeliveryResult> {
    this.calls.push(input);
    return this.next;
  }
}

const report = (version: number, reportedAt: string, tenantId = 'tenant-a', deviceId = 'device-001'): DeviceReport => ({ tenantId, deviceId, configurationVersion: version, reportedAt });

describe('ReconciliationService', () => {
  let service: ReconciliationService;
  let delivery: FakeDelivery;

  beforeEach(() => {
    delivery = new FakeDelivery();
    service = new ReconciliationService(new InMemoryDeviceStateRepository(), delivery);
  });

  it('does not deliver before a device has reported', async () => {
    const state = await service.setDesiredVersion('tenant-a', 'device-001', 12);
    expect(state.deliveryStatus).toBe('PENDING');
    expect(state.reportedVersion).toBeUndefined();
    expect(delivery.calls).toHaveLength(0);
  });

  it('delivers a mismatch and marks a matching report synchronized', async () => {
    await service.setDesiredVersion('tenant-a', 'device-001', 12);
    const delivered = await service.processReport(report(10, '2026-08-13T10:30:00Z'));
    expect(delivered.deliveryStatus).toBe('DELIVERED');
    expect(delivery.calls).toHaveLength(1);
    const synchronized = await service.processReport(report(12, '2026-08-13T10:31:00Z'));
    expect(synchronized.deliveryStatus).toBe('SYNCHRONIZED');
    expect(delivery.calls).toHaveLength(1);
  });

  it('ignores duplicate and out-of-order reports, including equal timestamps', async () => {
    await service.setDesiredVersion('tenant-a', 'device-001', 12);
    await service.processReport(report(10, '2026-08-13T10:30:00Z'));
    const duplicate = await service.processReport(report(12, '2026-08-13T10:30:00Z'));
    const stale = await service.processReport(report(9, '2026-08-13T10:29:00Z'));
    expect(duplicate.reportedVersion).toBe(10);
    expect(stale.reportedVersion).toBe(10);
    expect(delivery.calls).toHaveLength(1);
  });

  it('reconciles when desired configuration changes after a report', async () => {
    await service.setDesiredVersion('tenant-a', 'device-001', 12);
    await service.processReport(report(12, '2026-08-13T10:30:00Z'));
    const changed = await service.setDesiredVersion('tenant-a', 'device-001', 15);
    expect(changed.deliveryStatus).toBe('DELIVERED');
    expect(changed.desiredVersion).toBe(15);
    expect(delivery.calls.at(-1)?.desiredVersion).toBe(15);
  });

  it('isolates same device IDs across tenants and devices', async () => {
    await service.setDesiredVersion('tenant-a', 'device-001', 12);
    await service.setDesiredVersion('tenant-b', 'device-001', 20);
    await service.setDesiredVersion('tenant-a', 'device-002', 30);
    await service.processReport(report(10, '2026-08-13T10:30:00Z', 'tenant-b'));
    await service.processReport(report(30, '2026-08-13T10:30:00Z', 'tenant-a', 'device-002'));
    const tenantAState = await service.getState('tenant-a', 'device-001');
    expect(tenantAState.desiredVersion).toBe(12);
    expect(tenantAState.reportedVersion).toBeUndefined();
    expect(delivery.calls.map(call => [call.tenantId, call.deviceId, call.desiredVersion])).toEqual([['tenant-b', 'device-001', 20]]);
  });

  it.each([
    [{ outcome: 'FAILED', error: 'device rejected configuration' } as DeliveryResult, 'FAILED'],
    [{ outcome: 'UNKNOWN', error: 'timeout' } as DeliveryResult, 'PENDING']
  ])('does not falsely synchronize a %s delivery', async (result, expectedStatus) => {
    await service.setDesiredVersion('tenant-a', 'device-001', 12);
    delivery.next = result;
    const state = await service.processReport(report(10, '2026-08-13T10:30:00Z'));
    expect(state.deliveryStatus).toBe(expectedStatus);
    expect(state.lastError).toBe(result.error);
    expect(state.reportedVersion).not.toBe(state.desiredVersion);
  });

  it('retries failures and preserves the idempotency key', async () => {
    await service.setDesiredVersion('tenant-a', 'device-001', 12);
    delivery.next = { outcome: 'FAILED', error: 'temporary failure' };
    await service.processReport(report(10, '2026-08-13T10:30:00Z'));
    delivery.next = { outcome: 'DELIVERED' };
    const state = await service.reconcile('tenant-a', 'device-001');
    expect(state.deliveryStatus).toBe('DELIVERED');
    expect(delivery.calls[0].idempotencyKey).toBe(delivery.calls[1].idempotencyKey);
    expect(state.deliveryAttempt).toBe(2);
  });

  it('throws when explicitly reconciling an unknown device', async () => {
    await expect(service.reconcile('tenant-a', 'missing')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.getState('tenant-a', 'missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('serializes concurrent operations for one device', async () => {
    await service.setDesiredVersion('tenant-a', 'device-001', 12);
    const results = await Promise.all([
      service.processReport(report(10, '2026-08-13T10:30:00Z')),
      service.processReport(report(12, '2026-08-13T10:31:00Z'))
    ]);
    expect(results.at(-1)?.reportedVersion).toBe(12);
    expect((await service.getState('tenant-a', 'device-001')).reportedVersion).toBe(12);
  });
});
