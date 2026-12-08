import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

const MUTATIONS = ['POST', 'PATCH', 'PUT', 'DELETE'];
const LOGGED_ROLES = ['admin', 'manager', 'staff'];
const SENSITIVE_KEY = /password|token|secret|otp|authorization/i;

/**
 * Ghi lai cac thao tac thay doi du lieu cua admin/manager/staff.
 * Khong bao gio lam hong request: moi loi ghi log deu bi nuot.
 */
@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly model: Model<AuditLogDocument>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();

    if (!MUTATIONS.includes(req.method)) {
      return next.handle();
    }

    const user = req.user;
    if (!user || !LOGGED_ROLES.includes(user.role)) {
      return next.handle();
    }

    return next.handle().pipe(
      tap(() => this.write(req, 200)),
      catchError((err) => {
        this.write(req, err?.status || err?.statusCode || 500);
        return throwError(() => err);
      }),
    );
  }

  private write(req: any, statusCode: number) {
    try {
      const user = req.user;
      const path = (req.originalUrl || req.url || '').split('?')[0];
      // /api/v1/<entity>/...
      const segments = path.split('/').filter(Boolean);
      const entity = segments[2] || '';
      const entityId =
        req.params?.id || req.params?.orderId || req.params?.code || '';

      const doc = {
        userId:
          user?._id && Types.ObjectId.isValid(user._id)
            ? new Types.ObjectId(user._id)
            : undefined,
        userEmail: user?.email || '',
        userRole: user?.role || '',
        method: req.method,
        path,
        entity,
        entityId: String(entityId || ''),
        description: `${req.method} ${path}`,
        body: this.redact(req.body),
        statusCode,
        ip:
          (req.headers?.['x-forwarded-for'] || '')
            .toString()
            .split(',')[0]
            .trim() ||
          req.ip ||
          '',
        userAgent: (req.headers?.['user-agent'] || '').toString().slice(0, 300),
      };

      this.model.create(doc).catch(() => {
        /* ignore logging errors */
      });
    } catch {
      /* ignore logging errors */
    }
  }

  private redact(value: any, depth = 0): any {
    if (depth > 3) return '[deep]';
    if (value === null || value === undefined) return value;
    if (Array.isArray(value)) {
      return value.slice(0, 20).map((v) => this.redact(v, depth + 1));
    }
    if (typeof value === 'object') {
      const out: Record<string, any> = {};
      for (const [k, v] of Object.entries(value)) {
        out[k] = SENSITIVE_KEY.test(k) ? '***' : this.redact(v, depth + 1);
      }
      return out;
    }
    if (typeof value === 'string' && value.length > 500) {
      return value.slice(0, 500) + '…';
    }
    return value;
  }
}