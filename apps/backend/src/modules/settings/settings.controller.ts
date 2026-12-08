import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateStoreSettingsDto } from './dto/update-store-settings.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ModuleKey } from '../auth/decorators/module-key.decorator';
import { ModuleAccessGuard } from '../auth/guards/module-access.guard';

enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
}

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // Public: trang chu / footer can doc thong tin cua hang
  @Get()
  @ApiOperation({ summary: 'Thong tin cua hang (public)' })
  async get() {
    return this.settingsService.get();
  }

  @Patch()
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ModuleKey('settings')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cap nhat thong tin cua hang (admin/manager)' })
  async update(@Body() dto: UpdateStoreSettingsDto) {
    return this.settingsService.update(dto);
  }
}