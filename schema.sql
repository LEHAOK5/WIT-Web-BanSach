-- =============================================================================
-- HỆ THỐNG CƠ SỞ DỮ LIỆU CỬA HÀNG TRỰC TUYẾN FASHION HUB (FISHION)
-- Hệ quản trị CSDL: PostgreSQL 14+ (Supabase)
-- Chuẩn hóa: 3NF, Tuân thủ giao dịch ACID, Tương thích 100% Backend & Frontend
-- =============================================================================

-- 1. Bảng Người dùng & Phân quyền (users)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'STAFF_SALE', 'STAFF_WAREHOUSE', 'ADMIN')),
    loyalty_points INT DEFAULT 0 CHECK (loyalty_points >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng Sổ địa chỉ người nhận (addresses)
CREATE TABLE IF NOT EXISTS addresses (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
    receiver_name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    province_city VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    ward VARCHAR(100) NOT NULL,
    street_detail VARCHAR(255) NOT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bảng Danh mục sản phẩm đa cấp (categories)
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(36) PRIMARY KEY,
    parent_id VARCHAR(36) REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    image_url VARCHAR(500),
    item_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bảng Sản phẩm chung (products)
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(36) PRIMARY KEY,
    category_id VARCHAR(36) REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(220) UNIQUE NOT NULL,
    description TEXT,
    material VARCHAR(255),
    base_price DECIMAL(12,2) NOT NULL CHECK (base_price >= 0),
    original_price DECIMAL(12,2) NOT NULL CHECK (original_price >= base_price),
    discount_badge VARCHAR(50),
    image_url VARCHAR(500),
    images JSONB DEFAULT '[]'::jsonb,
    available_colors JSONB DEFAULT '[]'::jsonb,
    available_sizes JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    rating_avg DECIMAL(2,1) DEFAULT 5.0,
    rating_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Bảng Biến thể sản phẩm (product_variants: Màu, Size, SKU, Kho)
CREATE TABLE IF NOT EXISTS product_variants (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku VARCHAR(50) UNIQUE NOT NULL,
    color VARCHAR(50) NOT NULL,
    color_hex VARCHAR(20) NOT NULL,
    size VARCHAR(20) NOT NULL,
    price DECIMAL(12,2) NOT NULL CHECK (price >= 0),
    original_price DECIMAL(12,2) NOT NULL,
    stock_quantity INT NOT NULL CHECK (stock_quantity >= 0),
    image_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Bảng Mã giảm giá (coupons)
CREATE TABLE IF NOT EXISTS coupons (
    id VARCHAR(36) PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('PERCENT', 'FIXED')),
    discount_value DECIMAL(10,2) NOT NULL CHECK (discount_value > 0),
    min_order_value DECIMAL(12,2) DEFAULT 0,
    max_discount DECIMAL(12,2),
    description TEXT,
    usage_limit INT NOT NULL DEFAULT 1000,
    used_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    expired_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Bảng Đơn hàng (orders)
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(36) PRIMARY KEY,
    order_code VARCHAR(30) UNIQUE NOT NULL,
    user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    receiver_name VARCHAR(100) NOT NULL,
    receiver_phone VARCHAR(15) NOT NULL,
    shipping_address VARCHAR(255) NOT NULL,
    subtotal_amount DECIMAL(12,2) NOT NULL,
    shipping_fee DECIMAL(12,2) DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    final_amount DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('VIETQR', 'COD', 'VNPAY', 'MOMO')),
    payment_status VARCHAR(20) DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PAID', 'REFUNDED')),
    order_status VARCHAR(20) DEFAULT 'PENDING' CHECK (order_status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED')),
    coupon_id VARCHAR(36) REFERENCES coupons(id) ON DELETE SET NULL,
    coupon_code VARCHAR(30),
    qr_code_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Bảng Chi tiết từng món trong đơn hàng (order_items - Snapshot bất biến)
CREATE TABLE IF NOT EXISTS order_items (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(36) REFERENCES products(id) ON DELETE SET NULL,
    variant_id VARCHAR(36) REFERENCES product_variants(id) ON DELETE SET NULL,
    product_name VARCHAR(200) NOT NULL,
    variant_info VARCHAR(100) NOT NULL,
    color VARCHAR(50),
    size VARCHAR(20),
    image_url VARCHAR(500),
    unit_price DECIMAL(12,2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    total_price DECIMAL(12,2) GENERATED ALWAYS AS (unit_price * quantity) STORED
);

-- 9. Bảng Giao dịch thanh toán & Webhook Log (payments)
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    gateway VARCHAR(50) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    transaction_code VARCHAR(100),
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
    raw_webhook_payload JSONB,
    paid_at TIMESTAMP WITH TIME ZONE
);

-- Đảm bảo bổ sung cột nếu bảng đã được tạo từ phiên bản cũ trước đó
ALTER TABLE categories ADD COLUMN IF NOT EXISTS item_count INT DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);
ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS available_colors JSONB DEFAULT '[]'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS available_sizes JSONB DEFAULT '[]'::jsonb;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(30);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_code_url TEXT;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS color VARCHAR(50);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS size VARCHAR(20);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);

-- 10. Chỉ mục hiệu năng cao (Indexes)
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_sku ON product_variants(sku);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- =============================================================================
-- DỮ LIỆU KHỞI TẠO (SEED DATA) CHO PROJECT FISHION / FASHION HUB
-- =============================================================================

-- Dữ liệu người dùng mẫu
INSERT INTO users (id, email, phone, password_hash, full_name, role, loyalty_points) VALUES
('usr-1', 'nguyenvana@example.com', '0987654321', '$2b$10$demo_hash_customer_only', 'Nguyễn Văn A', 'CUSTOMER', 120),
('usr-admin', 'admin@fashionhub.vn', '076238235', '$2b$10$demo_hash_admin_only', 'Quản trị Fashion Hub', 'ADMIN', 0)
ON CONFLICT (id) DO NOTHING;

-- Dữ liệu danh mục mẫu
INSERT INTO categories (id, name, slug, image_url, item_count) VALUES
('cat-1', 'Đồ Nam', 'do-nam', 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=500', 124),
('cat-2', 'Đồ Nữ', 'do-nu', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=500', 198),
('cat-3', 'Phụ kiện', 'phu-kien', 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=500', 65),
('cat-4', 'Bộ mặc nhà', 'bo-mac-nha', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=500', 42)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    image_url = EXCLUDED.image_url,
    item_count = EXCLUDED.item_count;

-- Dữ liệu 8 sản phẩm khớp với Frontend & Backend của Fishsion
INSERT INTO products (
    id, category_id, name, slug, description, material,
    base_price, original_price, discount_badge, image_url, images,
    available_colors, available_sizes, is_active, rating_avg, rating_count, created_at
) VALUES
(
    'prod-1', 'cat-1', 'Áo khoác Blazer Classic Nam', 'ao-khoac-blazer-classic-nam',
    'Áo khoác Blazer Classic Nam, phom dáng Hàn Quốc trẻ trung hiện đại, đệm vai tinh tế, tôn dáng người mặc. Thích hợp đi làm, dự tiệc và dạo phố.',
    'Vải tuyết mưa cao cấp 2 lớp, chống nhăn, lót lụa mềm mại thoáng khí.',
    459000, 549000, 'Bán chạy',
    'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=800","https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800","https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Be","hex":"#C4A482"},{"name":"Đen","hex":"#1C1917"},{"name":"Xám đậm","hex":"#44403C"}]'::jsonb,
    '["S","M","L","XL"]'::jsonb,
    TRUE, 5.0, 128, '2026-11-01T08:00:00Z'
),
(
    'prod-2', 'cat-1', 'Quần tây baggy nam xếp ly', 'quan-tay-baggy-nam',
    'Quần tây baggy xếp ly phong cách tối giản, cạp chun nửa sau co giãn thoải mái, đứng phom tôn dáng.',
    'Vải Kaki dệt sợi Spandex co giãn nhẹ, không xù lông.',
    399000, 469000, 'Giảm 15%',
    'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Đen","hex":"#18181B"},{"name":"Xám ghi","hex":"#71717A"}]'::jsonb,
    '["S","M","L","XL"]'::jsonb,
    TRUE, 5.0, 94, '2026-11-02T08:00:00Z'
),
(
    'prod-3', 'cat-1', 'Quần tây suông ống đứng tôn dáng', 'quan-tay-suong-ong-dung',
    'Quần tây ống đứng thời trang, đường ly sắc sảo giúp đôi chân trông dài và thẳng hơn.',
    'Vải Wool pha Polyester chống nhăn, giữ nếp suốt cả ngày.',
    359000, 459000, 'Giảm 22%',
    'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Đen","hex":"#18181B"},{"name":"Nâu cà phê","hex":"#451A03"}]'::jsonb,
    '["S","M","L","XL"]'::jsonb,
    TRUE, 5.0, 76, '2026-11-03T08:00:00Z'
),
(
    'prod-4', 'cat-4', 'Bộ mặc nhà cao cấp nỉ bông ấm áp', 'bo-mac-nha-cao-cap',
    'Set bộ mặc nhà mùa đông chất nỉ bông ấm áp, mềm mịn êm ái trên da, thiết kế thanh lịch mặc ở nhà hay dạo phố đều đẹp.',
    'Nỉ bông lót lông cừu tổng hợp cao cấp, giữ ấm vượt trội.',
    459000, 489000, 'Giảm 16%',
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Be kem","hex":"#E7D7C1"},{"name":"Nâu đất","hex":"#78350F"}]'::jsonb,
    '["S","M","L"]'::jsonb,
    TRUE, 5.0, 62, '2026-11-04T08:00:00Z'
),
(
    'prod-5', 'cat-1', 'Áo khoác Biker da cừu phong cách', 'ao-khoac-biker-da-cuu',
    'Áo khoác da Biker form đứng nam tính, khóa kéo kim loại chống gỉ, lót trần bông nhẹ giữ ấm tốt.',
    'Da PU cao cấp bề mặt sần tự nhiên, không bong tróc.',
    890000, 1150000, 'Hot Deal',
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Đen","hex":"#09090B"}]'::jsonb,
    '["M","L","XL"]'::jsonb,
    TRUE, 5.0, 45, '2026-11-05T08:00:00Z'
),
(
    'prod-6', 'cat-2', 'Áo len dệt kim cổ lọ nữ ấm áp', 'ao-len-det-kim-co-lo-nu',
    'Áo len cổ lọ dệt kim sợi mảnh siêu mềm, ôm nhẹ đường cong cơ thể, dễ phối với chân váy hoặc blazer.',
    'Sợi Acrylic pha Cashmere tổng hợp chống ngứa, giữ nhiệt tốt.',
    380000, 450000, 'Thu Đông 2026',
    'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Be","hex":"#D7C4B7"},{"name":"Trắng sữa","hex":"#FDFBF7"}]'::jsonb,
    '["Freesize"]'::jsonb,
    TRUE, 5.0, 110, '2026-11-06T08:00:00Z'
),
(
    'prod-7', 'cat-3', 'Túi xách nữ chần chỉ khóa mạ vàng', 'tui-xach-nu-chan-chi',
    'Túi đeo chéo / kẹp nách sang trọng, quai xích kim loại mạ vàng cao cấp, ngăn trong rộng rãi.',
    'Da tổng hợp vân chéo chống trầy xước, khóa kim loại cao cấp.',
    550000, 690000, 'Giảm 20%',
    'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Đen","hex":"#18181B"},{"name":"Trắng kem","hex":"#F5F5F4"}]'::jsonb,
    '["Tiêu chuẩn"]'::jsonb,
    TRUE, 4.8, 88, '2026-11-07T08:00:00Z'
),
(
    'prod-8', 'cat-1', 'Áo Polo nam dệt kim cao cấp', 'ao-polo-nam-det-kim',
    'Áo polo dệt kim cổ bẻ tinh tế, sợi vải thoáng mát thấm hút mồ hôi tối đa, phong cách lịch lãm.',
    '100% Cotton chải kỹ khử khuẩn, không bai dão sau giặt.',
    299000, 380000, 'Ưu đãi',
    'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&q=80&w=600',
    '["https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&q=80&w=800"]'::jsonb,
    '[{"name":"Đen","hex":"#18181B"},{"name":"Xanh Navy","hex":"#1E293B"}]'::jsonb,
    '["S","M","L","XL"]'::jsonb,
    TRUE, 4.9, 142, '2026-11-08T08:00:00Z'
)
ON CONFLICT (id) DO NOTHING;

-- Dữ liệu biến thể sản phẩm
INSERT INTO product_variants (id, product_id, sku, color, color_hex, size, price, original_price, stock_quantity, image_url) VALUES
('var-1', 'prod-1', 'BLZ-BEI-S', 'Be', '#C4A482', 'S', 459000, 549000, 15, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600'),
('var-2', 'prod-1', 'BLZ-BEI-M', 'Be', '#C4A482', 'M', 459000, 549000, 30, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600'),
('var-3', 'prod-1', 'BLZ-BEI-L', 'Be', '#C4A482', 'L', 459000, 549000, 25, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600'),
('var-4', 'prod-1', 'BLZ-BLK-L', 'Đen', '#1C1917', 'L', 459000, 549000, 20, 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=600'),
('var-5', 'prod-2', 'QTB-BLK-L', 'Đen', '#18181B', 'L', 399000, 469000, 40, 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=600'),
('var-6', 'prod-3', 'QTS-BLK-M', 'Đen', '#18181B', 'M', 359000, 459000, 35, 'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&q=80&w=600'),
('var-7', 'prod-4', 'BMN-BEI-M', 'Be kem', '#E7D7C1', 'M', 459000, 489000, 22, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=600'),
('var-8', 'prod-5', 'BIK-BLK-L', 'Đen', '#09090B', 'L', 890000, 1150000, 12, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=600'),
('var-9', 'prod-6', 'LEN-BEI-FS', 'Be', '#D7C4B7', 'Freesize', 380000, 450000, 50, 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&q=80&w=600'),
('var-10', 'prod-7', 'TUI-BLK-STD', 'Đen', '#18181B', 'Tiêu chuẩn', 550000, 690000, 18, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=600'),
('var-11', 'prod-8', 'POL-BLK-M', 'Đen', '#18181B', 'M', 299000, 380000, 45, 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&q=80&w=600')
ON CONFLICT (id) DO NOTHING;

-- Dữ liệu mã giảm giá mẫu
INSERT INTO coupons (id, code, discount_type, discount_value, min_order_value, description, expired_at) VALUES
('coup-1', 'FASHIONHUB', 'PERCENT', 10.0, 0, 'Giảm 10% cho đơn hàng đầu tiên chào mừng khách mới', '2027-12-31 23:59:59+07'),
('coup-2', 'FREESHIP', 'FIXED', 30000.0, 300000.0, 'Miễn phí vận chuyển toàn quốc cho đơn từ 300.000 đ', '2027-12-31 23:59:59+07'),
('coup-3', 'GIAM10', 'PERCENT', 10.0, 0, 'Giảm 10% toàn bộ giỏ hàng', '2027-12-31 23:59:59+07')
ON CONFLICT (id) DO UPDATE SET
    description = EXCLUDED.description,
    discount_type = EXCLUDED.discount_type,
    discount_value = EXCLUDED.discount_value,
    min_order_value = EXCLUDED.min_order_value;

-- Dữ liệu đơn hàng mẫu
INSERT INTO orders (
    id, order_code, user_id, receiver_name, receiver_phone, shipping_address,
    subtotal_amount, shipping_fee, discount_amount, final_amount,
    payment_method, payment_status, order_status, coupon_id, coupon_code, qr_code_url,
    created_at, updated_at
) VALUES (
    'ord-1', 'FH-20261120-891', 'usr-1', 'Nguyễn Văn A', '0987654321',
    'Số 123 Đường Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội',
    858000, 0, 0, 858000,
    'VIETQR', 'PAID', 'CONFIRMED', 'coup-1', 'FASHIONHUB',
    'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=VietQR_FH-20261120-891',
    '2026-11-20T14:30:00Z', '2026-11-20T14:35:00Z'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_info, color, size, image_url, unit_price, quantity) VALUES
('oi-1', 'ord-1', 'prod-1', 'var-3', 'Áo khoác Blazer Classic Nam', 'Be / L', 'Be', 'L', 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600', 459000, 1),
('oi-2', 'ord-1', 'prod-2', 'var-5', 'Quần tây baggy nam xếp ly', 'Đen / L', 'Đen', 'L', 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=600', 399000, 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO payments (id, order_id, gateway, amount, transaction_code, status, paid_at) VALUES
('pay-1', 'ord-1', 'VIETQR', 858000, 'FT26112089101', 'SUCCESS', '2026-11-20T14:35:00Z')
ON CONFLICT (id) DO NOTHING;
