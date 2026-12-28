import { Test, TestingModule } from '@nestjs/testing';
import { AdminDomainClientServiceTsService } from './admin-domain-client.service.ts.service.js';

describe('AdminDomainClientServiceTsService', () => {
  let service: AdminDomainClientServiceTsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminDomainClientServiceTsService],
    }).compile();

    service = module.get<AdminDomainClientServiceTsService>(AdminDomainClientServiceTsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
