import { Module } from '@nestjs/common';
import { ReconciliationModule } from '../reconciliation/reconciliation.module';
import { ReconciliationController } from './reconciliation.controller';

@Module({ imports: [ReconciliationModule], controllers: [ReconciliationController] })
export class ApiModule {}
