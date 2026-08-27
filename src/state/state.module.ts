import { Module } from '@nestjs/common';
import { InMemoryDeviceStateRepository } from './state.repository';
import { DEVICE_STATE_REPOSITORY } from '../reconciliation/reconciliation.service';

@Module({ providers: [{ provide: DEVICE_STATE_REPOSITORY, useClass: InMemoryDeviceStateRepository }], exports: [DEVICE_STATE_REPOSITORY] })
export class StateModule {}
