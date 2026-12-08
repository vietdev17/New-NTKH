import { SetMetadata } from '@nestjs/common';

export const MODULE_KEY = 'module_key';

/**
 * Danh dau controller/route thuoc module nghiep vu nao (orders, products, ...).
 * Dung cung ModuleAccessGuard de gioi han manager/staff theo moduleAccess.
 */
export const ModuleKey = (key: string) => SetMetadata(MODULE_KEY, key);