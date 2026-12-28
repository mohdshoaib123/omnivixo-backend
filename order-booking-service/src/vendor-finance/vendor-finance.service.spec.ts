import { Test, TestingModule } from '@nestjs/testing';
import { VendorFinanceService } from './vendor-finance.service.js';

describe('VendorFinanceService', () => {
  let service: VendorFinanceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [VendorFinanceService],
    }).compile();

    service = module.get<VendorFinanceService>(VendorFinanceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
