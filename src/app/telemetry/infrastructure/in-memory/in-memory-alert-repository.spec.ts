import { describeAlertRepositoryContract } from '../testing/alert-repository.contract';

import { InMemoryAlertRepository } from './in-memory-alert-repository';

describeAlertRepositoryContract('InMemoryAlertRepository', (initialRules) => new InMemoryAlertRepository(initialRules));
