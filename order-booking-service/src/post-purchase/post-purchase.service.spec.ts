import { Test, TestingModule } from '@nestjs/testing';
import { PostPurchaseService } from './post-purchase.service.js';

describe('PostPurchaseService', () => {
  let service: PostPurchaseService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PostPurchaseService],
    }).compile();

    service = module.get<PostPurchaseService>(PostPurchaseService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
