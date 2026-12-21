import { Test, TestingModule } from '@nestjs/testing';
import { LocalServicesService } from './local-services.service.js';

describe('LocalServicesService', () => {
  let service: LocalServicesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LocalServicesService],
    }).compile();

    service = module.get<LocalServicesService>(LocalServicesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
