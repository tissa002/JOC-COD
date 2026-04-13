import { db } from './db';
import { Product } from '../types';
import { syncManager } from './syncManager';

export class ProductsService {
  async getAll() {
    return await db.products.toArray();
  }

  async getById(id: string) {
    return await db.products.get(id);
  }

  async add(product: Product) {
    await db.products.add(product);
    await syncManager.enqueue('products', 'add', product);
    return product;
  }

  async update(id: string, updates: Partial<Product>) {
    const existing = await db.products.get(id);
    if (!existing) throw new Error('Product not found');
    
    const updated = { ...existing, ...updates };
    await db.products.put(updated);
    await syncManager.enqueue('products', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.products.delete(id);
    await syncManager.enqueue('products', 'delete', { id });
  }

  async updateStock(id: string, quantity: number) {
    const product = await db.products.get(id);
    if (product) {
      const updated = { ...product, stock: product.stock + quantity };
      await db.products.put(updated);
      await syncManager.enqueue('products', 'update', updated);
      return updated;
    }
    return null;
  }
}

export const productsService = new ProductsService();
