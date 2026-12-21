import { Test, TestingModule } from '@nestjs/testing';
import { NearbyController } from './nearby.controller.js';

describe('NearbyController', () => {
  let controller: NearbyController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NearbyController],
    }).compile();

    controller = module.get<NearbyController>(NearbyController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
