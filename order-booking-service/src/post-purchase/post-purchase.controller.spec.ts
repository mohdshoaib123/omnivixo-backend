import { Test, TestingModule } from '@nestjs/testing';
import { PostPurchaseController } from './post-purchase.controller.js';

describe('PostPurchaseController', () => {
  let controller: PostPurchaseController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PostPurchaseController],
    }).compile();

    controller = module.get<PostPurchaseController>(PostPurchaseController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
