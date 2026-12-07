import { IsString, IsNotEmpty, IsOptional, MaxLength, IsNumber, Min } from 'class-validator';

export class DeliverOrderDto {
  @IsNotEmpty({ message: 'Anh chung minh giao hang la bat buoc' })
  @IsString()
  proofImage: string; // URL anh tu Upload module

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string; // Ghi chu khi giao (VD: "De o bao ve")

  @IsOptional()
  @IsNumber()
  @Min(0)
  collectedAmount?: number; // So tien shipper thu hoi khi giao (COD / phan con lai cua don dat coc)
}
