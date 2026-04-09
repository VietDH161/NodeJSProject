const required = [
  'DATABASE_URL',
  'AT_SECRET',
  'RT_SECRET',
] as const;

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  PORT: parseInt(process.env.PORT ?? '3000', 10),
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  DATABASE_URL: process.env.DATABASE_URL as string,
  AT_SECRET: process.env.AT_SECRET as string,
  RT_SECRET: process.env.RT_SECRET as string,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? '',
  MAIL_HOST: process.env.MAIL_HOST ?? 'smtp.gmail.com',
  MAIL_PORT: parseInt(process.env.MAIL_PORT ?? '587', 10),
  MAIL_USER: process.env.MAIL_USER ?? '',
  MAIL_PASS: process.env.MAIL_PASS ?? '',
  VNPAY_TMN_CODE: process.env.VNPAY_TMN_CODE ?? '',
  VNPAY_HASH_SECRET: process.env.VNPAY_HASH_SECRET ?? '',
  VNPAY_PAYMENT_URL: process.env.VNPAY_PAYMENT_URL ?? 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  VNPAY_RETURN_URL: process.env.VNPAY_RETURN_URL ?? 'http://localhost:3000/api/v1/payments/vnpay-return',
};
