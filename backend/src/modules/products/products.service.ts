import { Injectable, NotFoundException } from '@nestjs/common';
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

@Injectable()
export class ProductsService {
  private categories: Category[] = [
    {
      id: 'cat-1',
      name: 'Đồ Nam',
      slug: 'do-nam',
      image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=500',
      itemCount: 124,
    },
    {
      id: 'cat-2',
      name: 'Đồ Nữ',
      slug: 'do-nu',
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=500',
      itemCount: 198,
    },
    {
      id: 'cat-3',
      name: 'Phụ kiện',
      slug: 'phu-kien',
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=500',
      itemCount: 65,
    },
    {
      id: 'cat-4',
      name: 'Bộ mặc nhà',
      slug: 'bo-mac-nha',
      image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=500',
      itemCount: 42,
    },
  ];

  private products: Product[] = [
    {
      id: 'prod-1',
      name: 'Áo khoác Blazer Classic Nam',
      slug: 'ao-khoac-blazer-classic-nam',
      category: 'Đồ Nam',
      categorySlug: 'do-nam',
      basePrice: 459000,
      originalPrice: 549000,
      discountBadge: 'Bán chạy',
      rating: 5,
      reviewCount: 128,
      image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600',
      images: [
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=800',
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800',
        'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=800',
      ],
      description: 'Áo khoác Blazer Classic Nam, phom dáng Hàn Quốc trẻ trung hiện đại, đệm vai tinh tế, tôn dáng người mặc.',
      material: 'Vải tuyết mưa cao cấp 2 lớp, chống nhăn, lót lụa mềm mại thoáng khí.',
      availableColors: [
        { name: 'Be', hex: '#C4A482' },
        { name: 'Đen', hex: '#1C1917' },
        { name: 'Xám đậm', hex: '#44403C' },
      ],
      availableSizes: ['S', 'M', 'L', 'XL'],
      variants: [
        {
          id: 'var-1',
          sku: 'BLZ-BEI-S',
          color: 'Be',
          colorHex: '#C4A482',
          size: 'S',
          price: 459000,
          originalPrice: 549000,
          stock: 15,
          image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600',
        },
        {
          id: 'var-2',
          sku: 'BLZ-BEI-M',
          color: 'Be',
          colorHex: '#C4A482',
          size: 'M',
          price: 459000,
          originalPrice: 549000,
          stock: 30,
          image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600',
        },
        {
          id: 'var-3',
          sku: 'BLZ-BEI-L',
          color: 'Be',
          colorHex: '#C4A482',
          size: 'L',
          price: 459000,
          originalPrice: 549000,
          stock: 25,
          image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600',
        },
      ],
      createdAt: '2026-11-01T08:00:00Z',
    },
    {
      id: 'prod-2',
      name: 'Quần tây baggy nam xếp ly',
      slug: 'quan-tay-baggy-nam',
      category: 'Đồ Nam',
      categorySlug: 'do-nam',
      basePrice: 399000,
      originalPrice: 469000,
      discountBadge: 'Giảm 15%',
      rating: 5,
      reviewCount: 94,
      image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=600',
      images: ['https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=800'],
      description: 'Quần tây baggy xếp ly phong cách tối giản, cạp chun nửa sau co giãn thoải mái, đứng phom tôn dáng.',
      material: 'Vải Kaki dệt sợi Spandex co giãn nhẹ, không xù lông.',
      availableColors: [
        { name: 'Đen', hex: '#18181B' },
        { name: 'Xám ghi', hex: '#71717A' },
      ],
      availableSizes: ['S', 'M', 'L', 'XL'],
      variants: [],
      createdAt: '2026-11-02T08:00:00Z',
    },
    {
      id: 'prod-3',
      name: 'Quần tây suông ống đứng tôn dáng',
      slug: 'quan-tay-suong-ong-dung',
      category: 'Đồ Nam',
      categorySlug: 'do-nam',
      basePrice: 359000,
      originalPrice: 459000,
      discountBadge: 'Giảm 22%',
      rating: 5,
      reviewCount: 76,
      image: 'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&q=80&w=600',
      images: ['https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&q=80&w=800'],
      description: 'Quần tây ống đứng thời trang, đường ly sắc sảo giúp đôi chân trông dài và thẳng hơn.',
      material: 'Vải Wool pha Polyester chống nhăn, giữ nếp suốt cả ngày.',
      availableColors: [
        { name: 'Đen', hex: '#18181B' },
        { name: 'Nâu cà phê', hex: '#451A03' },
      ],
      availableSizes: ['S', 'M', 'L', 'XL'],
      variants: [],
      createdAt: '2026-11-03T08:00:00Z',
    },
    {
      id: 'prod-4',
      name: 'Bộ mặc nhà cao cấp nỉ bông ấm áp',
      slug: 'bo-mac-nha-cao-cap',
      category: 'Bộ mặc nhà',
      categorySlug: 'bo-mac-nha',
      basePrice: 459000,
      originalPrice: 489000,
      discountBadge: 'Giảm 16%',
      rating: 5,
      reviewCount: 62,
      image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=600',
      images: ['https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800'],
      description: 'Set bộ mặc nhà mùa đông chất nỉ bông ấm áp, mềm mịn êm ái trên da, thiết kế thanh lịch.',
      material: 'Nỉ bông lót lông cừu tổng hợp cao cấp, giữ ấm vượt trội.',
      availableColors: [
        { name: 'Be kem', hex: '#E7D7C1' },
        { name: 'Nâu đất', hex: '#78350F' },
      ],
      availableSizes: ['S', 'M', 'L'],
      variants: [],
      createdAt: '2026-11-04T08:00:00Z',
    },
  ];

  findAllCategories(): Category[] {
    return this.categories;
  }

  findAll(filters: FilterProductDto): { total: number; data: Product[] } {
    let result = [...this.products];

    // Filter category
    if (filters.category) {
      result = result.filter((p) => p.categorySlug === filters.category);
    }

    // Full-text search emulation
    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    // Price range
    if (filters.minPrice !== undefined) {
      result = result.filter((p) => p.basePrice >= filters.minPrice!);
    }
    if (filters.maxPrice !== undefined) {
      result = result.filter((p) => p.basePrice <= filters.maxPrice!);
    }

    // Sort
    if (filters.sort === 'price_asc') {
      result.sort((a, b) => a.basePrice - b.basePrice);
    } else if (filters.sort === 'price_desc') {
      result.sort((a, b) => b.basePrice - a.basePrice);
    } else if (filters.sort === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else {
      // newest
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return {
      total: result.length,
      data: result,
    };
  }

  findOne(idOrSlug: string): Product {
    const product = this.products.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (!product) {
      throw new NotFoundException(`Không tìm thấy sản phẩm với mã hoặc đường dẫn: "${idOrSlug}"`);
    }
    return product;
  }
}
