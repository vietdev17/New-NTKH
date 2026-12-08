import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ModuleKey } from '../auth/decorators/module-key.decorator';
import { ModuleAccessGuard } from '../auth/guards/module-access.guard';

enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
}

@ApiTags('audit')
@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
@ModuleKey('audit')
@ApiBearerAuth()
export class AuditController {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly model: Model<AuditLogDocument>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Nhat ky hoat dong admin (phan trang)' })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('userEmail') userEmail?: string,
    @Query('entity') entity?: string,
    @Query('method') method?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const conditions: any = {};

    if (userEmail) {
      conditions.userEmail = new RegExp(
        userEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );
    }
    if (entity) conditions.entity = entity;
    if (method) conditions.method = method.toUpperCase();

    if (from || to) {
      conditions.createdAt = {};
      if (from) (conditions.createdAt as any).$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        (conditions.createdAt as any).$lte = end;
      }
    }

    const [data, total] = await Promise.all([
      this.model
        .find(conditions)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean()
        .exec(),
      this.model.countDocuments(conditions),
    ]);

    return {
      data,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }
}