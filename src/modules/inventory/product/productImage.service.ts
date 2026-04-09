import { existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import { Product } from '../../../database/models/Product.model';
import { ProductImage } from '../../../database/models/ProductImage.model';
import { AppError } from '../../../common/errors/AppError';
import { sequelize } from '../../../config/database';

export class ProductImageService {

  async uploadImages(productId: number, files: Express.Multer.File[], mainIndex?: number) {
    const product = await Product.findOne({ where: { id: productId, deletedAt: null } });
    if (!product) throw new AppError(404, `Không tìm thấy sản phẩm ID ${productId}`);

    const existingMain = await ProductImage.findOne({ where: { product_id: productId, is_main: true } });
    const lastImage = await ProductImage.findOne({
      where: { product_id: productId },
      order: [['sort_order', 'DESC']],
    });
    const startOrder = ((lastImage as any)?.sort_order ?? -1) + 1;

    const newMainIdx = mainIndex !== undefined ? mainIndex : !existingMain ? 0 : undefined;

    const createData = files.map((file, i) => ({
      product_id: productId,
      url: `/uploads/products/${file.filename}`,
      is_main: newMainIdx === i,
      sort_order: startOrder + i,
    }));

    await sequelize.transaction(async (t) => {
      if (newMainIdx !== undefined && existingMain) {
        await existingMain.update({ is_main: false }, { transaction: t });
      }
      await ProductImage.bulkCreate(createData, { transaction: t });
    });

    return this.getProductImages(productId);
  }

  async getProductImages(productId: number) {
    return ProductImage.findAll({
      where: { product_id: productId },
      attributes: ['id', 'url', 'is_main', 'sort_order'],
      order: [['sort_order', 'ASC']],
    });
  }

  async setMainImage(productId: number, imageId: number) {
    const image = await ProductImage.findOne({ where: { id: imageId, product_id: productId } });
    if (!image) throw new AppError(404, 'Không tìm thấy ảnh sản phẩm');

    await sequelize.transaction(async (t) => {
      await ProductImage.update({ is_main: false }, { where: { product_id: productId, is_main: true }, transaction: t });
      await image.update({ is_main: true }, { transaction: t });
    });

    return this.getProductImages(productId);
  }

  async deleteImage(productId: number, imageId: number) {
    const image = await ProductImage.findOne({ where: { id: imageId, product_id: productId } });
    if (!image) throw new AppError(404, 'Không tìm thấy ảnh sản phẩm');

    const filePath = join(process.cwd(), image.url.replace(/^\//, ''));
    if (existsSync(filePath)) unlinkSync(filePath);

    await image.destroy();

    if (image.is_main) {
      const first = await ProductImage.findOne({ where: { product_id: productId }, order: [['sort_order', 'ASC']] });
      if (first) await first.update({ is_main: true });
    }

    return this.getProductImages(productId);
  }
}

export const productImageService = new ProductImageService();
