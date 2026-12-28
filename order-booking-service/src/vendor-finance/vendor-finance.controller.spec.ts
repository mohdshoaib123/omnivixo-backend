import { Test, TestingModule } from '@nestjs/testing';
import { VendorFinanceController } from './vendor-finance.controller.js';

describe('VendorFinanceController', () => {
  let controller: VendorFinanceController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VendorFinanceController],
    }).compile();

    controller = module.get<VendorFinanceController>(VendorFinanceController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
