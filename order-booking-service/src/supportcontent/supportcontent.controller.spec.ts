import { Test, TestingModule } from '@nestjs/testing';
import { SupportcontentController } from './supportcontent.controller.js';

describe('SupportcontentController', () => {
  let controller: SupportcontentController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SupportcontentController],
    }).compile();

    controller = module.get<SupportcontentController>(SupportcontentController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
