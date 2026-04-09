export enum Role {
  STAFF = 'STAFF',
  ADMIN = 'ADMIN',
  CUSTOMER = 'CUSTOMER',
}

export enum LogOpt {
  EMAIL = 'EMAIL',
  FACEBOOK = 'FACEBOOK',
  GOOGLE = 'GOOGLE',
}

export enum VerifyType {
  EMAIL_OTP = 'EMAIL_OTP',
  RESET_PASSWORD = 'RESET_PASSWORD',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  SHIPPED = 'SHIPPED',
  PAID = 'PAID',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentMethod {
  VNPAY = 'VNPAY',
  COD = 'COD',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}
