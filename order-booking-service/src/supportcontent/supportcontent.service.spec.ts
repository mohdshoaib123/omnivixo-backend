import { Test, TestingModule } from '@nestjs/testing';
import { SupportcontentService } from './supportcontent.service.js';

describe('SupportcontentService', () => {
  let service: SupportcontentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SupportcontentService],
    }).compile();

    service = module.get<SupportcontentService>(SupportcontentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
