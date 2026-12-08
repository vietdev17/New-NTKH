import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  Request,
  UseGuards,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ShipperService } from './shipper.service';
import { ShipperLocationService } from './shipper-location.service';
import { OrdersService } from '../orders/orders.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ModuleKey } from '../auth/decorators/module-key.decorator';
import { ModuleAccessGuard } from '../auth/guards/module-access.guard';
import {
  User,
  UserDocument,
  UserRole,
} from '../users/schemas/user.schema';
import {
  Order,
  OrderDocument,
  OrderStatus,
  PaymentMethod,
} from '../orders/schemas/order.schema';

@ApiTags('Admin Shippers')
@ApiBearerAuth()
@Controller('admin/shippers')
@ModuleKey('shippers')
@UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class AdminShipperController {
  constructor(
    private readonly shipperService: ShipperService,
    private readonly locationService: ShipperLocationService,
    private readonly ordersService: OrdersService,
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    @InjectModel(Order.name)
    private orderModel: Model<OrderDocument>,
  ) {}

  // ===== DANH SACH TAT CA SHIPPER =====
  @Get()
  async listShippers(
    @Query('status') status?: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
    @Query('search') search?: string,
  ): Promise<any> {
    const skip = (Number(page) - 1) * Number(limit);
    const conditions: any = { role: UserRole.SHIPPER, isDeleted: false };

    if (status) {
      conditions.status = status;
    }

    if (search) {
      const rx = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );
      conditions.$or = [
        { fullName: rx },
        { email: rx },
        { phone: rx },
      ];
    }

    const [data, total] = await Promise.all([
      this.userModel
        .find(conditions)
        .select(
          'fullName email phone avatar status createdAt',
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      this.userModel.countDocuments(conditions),
    ]);

    // Them thong ke cho moi shipper
    const shippersWithStats = await Promise.all(
      data.map(async (shipper) => {
        const [activeOrders, deliveredOrders] = await Promise.all([
          this.orderModel.countDocuments({
            shipperId: shipper._id,
            status: OrderStatus.IN_TRANSIT,
          }),
          this.orderModel.countDocuments({
            shipperId: shipper._id,
            status: OrderStatus.DELIVERED,
          }),
        ]);
        return {
          ...shipper,
          activeOrders,
          deliveredOrders,
        };
      }),
    );

    return {
      success: true,
      data: shippersWithStats,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  }

  // ===== VI TRI TAT CA SHIPPER DANG HOAT DONG (CHO BAN DO) =====
  @Get('locations')
  async getAllActiveLocations() {
    const data =
      await this.locationService.getAllActiveLocations();
    return {
      success: true,
      data,
    };
  }

  // ===== TIM SHIPPER GAN VI TRI =====
  @Get('nearby')
  async findNearbyShippers(
    @Query('lat') lat: number,
    @Query('lng') lng: number,
    @Query('radius') radius: number = 5,
  ): Promise<any> {
    if (!lat || !lng) {
      throw new BadRequestException(
        'Can truyen toa do lat va lng',
      );
    }

    const data = await this.locationService.getNearbyShippers(
      Number(lat),
      Number(lng),
      Number(radius),
    );

    return {
      success: true,
      data,
      meta: {
        searchCenter: { lat: Number(lat), lng: Number(lng) },
        radiusKm: Number(radius),
        found: data.length,
      },
    };
  }

  // ===== DANH SACH DON HANG CUA SHIPPER =====
  @Get(':id/orders')
  async getShipperOrders(
    @Param('id') id: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<any> {
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;
    const conditions = {
      shipperId: new Types.ObjectId(id),
      isDeleted: false,
    };

    const [data, total] = await Promise.all([
      this.orderModel
        .find(conditions)
        .select(
          'orderNumber status total depositAmount paymentMethod shippingStreet shippingWard shippingDistrict shippingProvince deliveredAt createdAt',
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      this.orderModel.countDocuments(conditions),
    ]);

    return {
      success: true,
      data,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  // ===== TONG HOP COD CAN QUYET TOAN (TAT CA SHIPPER) =====
  @Get('cod-summary')
  async getCodSummaryAll(): Promise<any> {
    const rows = await this.orderModel.aggregate([
      {
        $match: {
          status: OrderStatus.DELIVERED,
          paymentMethod: PaymentMethod.COD,
          codSettled: { $ne: true },
          isDeleted: false,
          shipperId: { $ne: null },
        },
      },
      {
        $group: {
          _id: '$shipperId',
          orderCount: { $sum: 1 },
          totalAmount: {
            $sum: {
              $ifNull: [
                '$collectedAmount',
                { $subtract: ['$total', { $ifNull: ['$depositAmount', 0] }] },
              ],
            },
          },
          oldestDeliveredAt: { $min: '$deliveredAt' },
        },
      },
      { $sort: { totalAmount: -1 } },
    ]);

    const ids = rows.map((r) => r._id);
    const users = await this.userModel
      .find({ _id: { $in: ids } })
      .select('fullName email phone avatar')
      .lean();
    const map = new Map(users.map((u: any) => [u._id.toString(), u]));

    const data = rows.map((r) => {
      const u: any = map.get(r._id.toString()) || {};
      return {
        shipperId: r._id,
        fullName: u.fullName || 'Shipper',
        email: u.email || '',
        phone: u.phone || '',
        avatar: u.avatar || '',
        orderCount: r.orderCount,
        totalAmount: r.totalAmount,
        oldestDeliveredAt: r.oldestDeliveredAt,
      };
    });

    return {
      success: true,
      data,
      summary: {
        shipperCount: data.length,
        orderCount: data.reduce((s2, r) => s2 + r.orderCount, 0),
        totalAmount: data.reduce((s2, r) => s2 + r.totalAmount, 0),
      },
    };
  }

  // ===== DANH SACH DON COD CHUA QUYET TOAN CUA 1 SHIPPER =====
  @Get(':id/cod-orders')
  async getShipperCodOrders(@Param('id') id: string): Promise<any> {
    const orders = await this.orderModel
      .find({
        shipperId: new Types.ObjectId(id),
        status: OrderStatus.DELIVERED,
        paymentMethod: PaymentMethod.COD,
        codSettled: { $ne: true },
        isDeleted: false,
      })
      .select(
        'orderNumber total depositAmount collectedAmount deliveredAt shippingFullName',
      )
      .sort({ deliveredAt: 1 })
      .lean();

    return {
      success: true,
      data: orders.map((o: any) => ({
        ...o,
        settleAmount:
          typeof o.collectedAmount === 'number'
            ? o.collectedAmount
            : Math.max(0, (o.total || 0) - (o.depositAmount || 0)),
      })),
    };
  }

  // ===== QUYET TOAN COD CHO SHIPPER =====
  @Post(':id/settle-cod')
  async settleCod(
    @Param('id') id: string,
    @Body() body: { orderIds?: string[] },
    @Request() req: any,
  ): Promise<any> {
    const conditions: any = {
      shipperId: new Types.ObjectId(id),
      status: OrderStatus.DELIVERED,
      paymentMethod: PaymentMethod.COD,
      codSettled: { $ne: true },
      isDeleted: false,
    };

    if (Array.isArray(body?.orderIds) && body.orderIds.length > 0) {
      const validIds = body.orderIds.filter((x) => Types.ObjectId.isValid(x));
      if (validIds.length === 0) {
        throw new BadRequestException('Danh sach don hang khong hop le');
      }
      conditions._id = { $in: validIds.map((x) => new Types.ObjectId(x)) };
    }

    const orders = await this.orderModel.find(conditions).lean();

    if (orders.length === 0) {
      throw new BadRequestException('Khong co don COD nao can quyet toan');
    }

    const totalAmount = orders.reduce((sum, o: any) => {
      return (
        sum +
        (typeof o.collectedAmount === 'number'
          ? o.collectedAmount
          : Math.max(0, (o.total || 0) - (o.depositAmount || 0)))
      );
    }, 0);

    await this.orderModel.updateMany(conditions, {
      $set: {
        codSettled: true,
        codSettledAt: new Date(),
        codSettledBy: req.user?._id || req.user?.sub,
      },
    });

    return {
      success: true,
      message: `Da quyet toan ${orders.length} don, tong ${totalAmount} VND`,
      data: {
        orderCount: orders.length,
        totalAmount,
      },
    };
  }

  // ===== CHI TIET SHIPPER =====
  @Get(':id')
  async getShipperDetail(@Param('id') id: string): Promise<any> {
    const shipper = await this.userModel
      .findOne({
        _id: new Types.ObjectId(id),
        role: UserRole.SHIPPER,
      })
      .select('-password')
      .lean();

    if (!shipper) {
      throw new NotFoundException('Shipper khong ton tai');
    }

    // Lay vi tri hien tai
    let currentLocation = null;
    try {
      currentLocation = await this.locationService.getLocation(id);
    } catch (e) {
      // Shipper chua bao gio cap nhat vi tri
    }

    // Lay thong ke
    const stats = await this.shipperService.getStats(id);

    return {
      success: true,
      data: {
        ...shipper,
        currentLocation,
        stats,
      },
    };
  }

  // ===== GAN DON THU CONG CHO SHIPPER =====
  @Post(':id/assign-order/:orderId')
  async assignOrder(
    @Param('id') shipperId: string,
    @Param('orderId') orderId: string,
  ) {
    // Gọi ordersService.assignShipper — chấp nhận CONFIRMED & PREPARING
    const order = await this.ordersService.assignShipper(orderId, shipperId);

    return {
      success: true,
      message: `Đã gán đơn ${order.orderNumber} cho shipper ${(order as any).shipperName}`,
      data: order,
    };
  }
}
