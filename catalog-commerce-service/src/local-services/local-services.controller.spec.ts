import { Test, TestingModule } from '@nestjs/testing';
import { LocalServicesController } from './local-services.controller.js';

describe('LocalServicesController', () => {
  let controller: LocalServicesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LocalServicesController],
    }).compile();

    controller = module.get<LocalServicesController>(LocalServicesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
