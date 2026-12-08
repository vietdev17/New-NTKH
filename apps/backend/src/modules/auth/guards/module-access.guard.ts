import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MODULE_KEY } from '../decorators/module-key.decorator';

/**
 * Gioi han quyen theo module cho manager/staff.
 *
 * - admin: luon duoc phep
 * - customer/shipper: bo qua (da duoc RolesGuard quan ly)
 * - manager/staff: neu user.moduleAccess rong => full quyen (mac dinh cu),
 *   neu co danh sach => chi duoc vao cac module trong danh sach.
 *
 * Phai chay SAU JwtAuthGuard de req.user da duoc gan.
 */
@Injectable()
export class ModuleAccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const moduleKey = this.reflector.getAllAndOverride<string>(MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!moduleKey) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return true;

    if (user.role === 'admin') return true;
    if (user.role !== 'manager' && user.role !== 'staff') return true;

    const access: unknown = user.moduleAccess;
    if (!Array.isArray(access) || access.length === 0) return true;

    if ((access as string[]).includes(moduleKey)) return true;

    throw new ForbiddenException(
      `Ban khong co quyen truy cap module "${moduleKey}"`,
    );
  }
}