import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SettingsService } from './settings.service';

@Controller('settings')
@UseGuards(AuthGuard('jwt'))
export class SettingsController {
  constructor(private settingsService: SettingsService) {}

  @Get()
  async getAll() {
    const data = await this.settingsService.getAll();
    return { message: 'Settings fetched', data };
  }

  @Put()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async update(@Body() body: { key: string; value: Record<string, any> }, @CurrentUser() user: any) {
    const data = await this.settingsService.set(body.key, body.value, user._id?.toString());
    return { message: 'Settings updated', data };
  }
}
