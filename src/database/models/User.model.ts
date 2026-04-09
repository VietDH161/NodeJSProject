import { Table, Column, Model, DataType, Unique, Index, Default, AllowNull, CreatedAt, UpdatedAt, DeletedAt } from 'sequelize-typescript';
import { Role, LogOpt } from '../../enums';

@Table({ tableName: 'User', paranoid: true, timestamps: true })
export class User extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @Unique
  @Index
  @Column(DataType.STRING)
  declare email: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare password: string | null;

  @Default(Role.CUSTOMER)
  @Column(DataType.ENUM(...Object.values(Role)))
  declare role: Role;

  @Default(false)
  @Column(DataType.BOOLEAN)
  declare isVerify: boolean;

  @Default(LogOpt.EMAIL)
  @Column(DataType.ENUM(...Object.values(LogOpt)))
  declare logOpt: LogOpt;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare hashedRefreshToken: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare logOptID: string | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @Index
  @DeletedAt
  declare deletedAt: Date | null;
}
