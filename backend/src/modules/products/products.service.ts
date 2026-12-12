import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service.js';
import { FilterProductDto } from './dto/filter-product.dto.js';

export interface ProductVariant {
  id: string;
  sku: string;
  color: string;
  colorHex: string;
  size: string;
  price: number;
  originalPrice: number;
  stock: number;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  categorySlug: string;
  basePrice: number;
  originalPrice: number;
  discountBadge?: string;
  rating: number;
  reviewCount: number;
  image: string;
  images: string[];
  description: string;
  material: string;
  availableColors: { name: string; hex: string }[];
  availableSizes: string[];
  variants: ProductVariant[];
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string;
  itemCount: number;
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  item_count: number | string | null;
  active_product_count: string;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  category_name: string | null;
  category_slug: string | null;
  base_price: string | number;
  original_price: string | number;
  discount_badge: string | null;
  rating_avg: string | number | null;
  rating_count: number | string | null;
  image_url: string | null;
  images: string[] | null;
  description: string | null;
  material: string | null;
  available_colors: { name: string; hex: string }[] | null;
  available_sizes: string[] | null;
  created_at: Date | string;
}

interface VariantRow {
  id: string;
  product_id: string;
  sku: string;
  color: string;
  color_hex: string;
  size: string;
  price: string | number;
  original_price: string | number;
  stock_quantity: number | string;
  image_url: string | null;
}

const SORT_CLAUSE: Record<string, string> = {
  price_asc: 'p.base_price ASC, p.created_at DESC',
  price_desc: 'p.base_price DESC, p.created_at DESC',
  rating: 'p.rating_avg DESC, p.rating_count DESC',
  newest: 'p.created_at DESC',
};

@Injectable()
export class ProductsService {
  constructor(private readonly db: DatabaseService) {}

  async findAllCategories(): Promise<Category[]> {
    const res = await this.db.query<CategoryRow>(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.image_url,
        c.item_count,
        COUNT(p.id) FILTER (WHERE p.is_active = TRUE)::text AS active_product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id, c.name, c.slug, c.image_url, c.item_count, c.created_at
      ORDER BY c.id ASC
    `);

    return res.rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      image: row.image_url ?? '',
      itemCount: Number(row.item_count) || Number(row.active_product_count) || 0,
    }));
  }

  async findAll(filters: FilterProductDto): Promise<{ total: number; data: Product[] }> {
    const conditions: string[] = ['p.is_active = TRUE'];
    const params: unknown[] = [];

    if (filters.category) {
      params.push(filters.category);
      conditions.push(`c.slug = $${params.length}`);
    }

    if (filters.search?.trim()) {
      params.push(`%${filters.search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(p.name ILIKE $${idx} OR COALESCE(p.description, '') ILIKE $${idx} OR COALESCE(c.name, '') ILIKE $${idx})`,
      );
    }

    if (filters.minPrice !== undefined) {
      params.push(filters.minPrice);
      conditions.push(`p.base_price >= $${params.length}`);
    }

    if (filters.maxPrice !== undefined) {
      params.push(filters.maxPrice);
      conditions.push(`p.base_price <= $${params.length}`);
    }

    const orderBy = SORT_CLAUSE[filters.sort ?? 'newest'] ?? SORT_CLAUSE.newest;
    const whereSql = conditions.join(' AND ');

    const res = await this.db.query<ProductRow>(
      `
      SELECT
        p.id,
        p.name,
        p.slug,
        c.name AS category_name,
        c.slug AS category_slug,
        p.base_price,
        p.original_price,
        p.discount_badge,
        p.rating_avg,
        p.rating_count,
        p.image_url,
        p.images,
        p.description,
        p.material,
        p.available_colors,
        p.available_sizes,
        p.created_at
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${whereSql}
      ORDER BY ${orderBy}
      `,
      params,
    );

    const variantsByProduct = await this.loadVariantsMap(res.rows.map((r) => r.id));
    const data = res.rows.map((row) => this.mapProduct(row, variantsByProduct.get(row.id) ?? []));

    return {
      total: data.length,
      data,
    };
  }

  async findOne(idOrSlug: string): Promise<Product> {
    const res = await this.db.query<ProductRow>(
      `
      SELECT
        p.id,
        p.name,
        p.slug,
        c.name AS category_name,
        c.slug AS category_slug,
        p.base_price,
        p.original_price,
        p.discount_badge,
        p.rating_avg,
        p.rating_count,
        p.image_url,
        p.images,
        p.description,
        p.material,
        p.available_colors,
        p.available_sizes,
        p.created_at
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE (p.id = $1 OR p.slug = $1) AND p.is_active = TRUE
      LIMIT 1
      `,
      [idOrSlug],
    );

    const row = res.rows[0];
    if (!row) {
      throw new NotFoundException(`Không tìm thấy sản phẩm với mã hoặc đường dẫn: "${idOrSlug}"`);
    }

    const variantsByProduct = await this.loadVariantsMap([row.id]);
    return this.mapProduct(row, variantsByProduct.get(row.id) ?? []);
  }

  private async loadVariantsMap(productIds: string[]): Promise<Map<string, ProductVariant[]>> {
    const map = new Map<string, ProductVariant[]>();
    if (productIds.length === 0) {
      return map;
    }

    const res = await this.db.query<VariantRow>(
      `
      SELECT id, product_id, sku, color, color_hex, size, price, original_price, stock_quantity, image_url
      FROM product_variants
      WHERE product_id = ANY($1::text[])
      ORDER BY created_at ASC, id ASC
      `,
      [productIds],
    );

    for (const v of res.rows) {
      const list = map.get(v.product_id) ?? [];
      list.push({
        id: v.id,
        sku: v.sku,
        color: v.color,
        colorHex: v.color_hex,
        size: v.size,
        price: Number(v.price),
        originalPrice: Number(v.original_price),
        stock: Number(v.stock_quantity),
        image: v.image_url ?? '',
      });
      map.set(v.product_id, list);
    }

    return map;
  }

  private mapProduct(row: ProductRow, variants: ProductVariant[]): Product {
    const images = Array.isArray(row.images) ? row.images : [];
    const mainImage = row.image_url || images[0] || variants[0]?.image || '';

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      category: row.category_name ?? 'Khác',
      categorySlug: row.category_slug ?? 'khac',
      basePrice: Number(row.base_price),
      originalPrice: Number(row.original_price),
      discountBadge: row.discount_badge ?? undefined,
      rating: Number(row.rating_avg ?? 5),
      reviewCount: Number(row.rating_count ?? 0),
      image: mainImage,
      images: images.length > 0 ? images : mainImage ? [mainImage] : [],
      description: row.description ?? '',
      material: row.material ?? '',
      availableColors: Array.isArray(row.available_colors) ? row.available_colors : [],
      availableSizes: Array.isArray(row.available_sizes) ? row.available_sizes : [],
      variants,
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
