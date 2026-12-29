export type ProductCategory =
  | "remeras"
  | "pantalones"
  | "buzos"
  | "vestidos"
  | "accesorios"
  | "calzado";

export type OrderStatus =
  | "pending_payment"
  | "payment_confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "astropay" | "transfer" | "efectivo" | "otro";

export type SaleChannel = "online" | "offline";

export type StockMap = Record<string, number>;

export interface ColorVariant {
  name:   string;                 // "negro", "rojo", "verde"
  images: string[];               // URLs de Cloudinary para este color
  stock:  Record<string, number>; // { "XS": 5, "S": 3, "M": 8 }
}

export interface ProductPublic {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: ProductCategory;
  images: string[];
  tags: string[];
  price_sale: number;
  stock: StockMap;
  color_variants: ColorVariant[];
  weight_g:   number | null;
  length_cm:  number | null;
  width_cm:   number | null;
  height_cm:  number | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductAdmin extends ProductPublic {
  price_cost: number;
  instagram_posted: boolean;
}

export interface OrderItem {
  product_id: string;
  slug: string;
  name: string;
  size: string;
  qty: number;
  price: number;
  color?: string | null;
  image?: string | null;
}

export interface CustomerAddress {
  street: string;
  city: string;
  province: string;
  zip: string;
}

export interface OrderPublic {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address: CustomerAddress;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_proof_url: string | null;
  astropay_payment_id: string | null;
  coupon_code: string | null;
  discount_amount: number | null;
  created_at: string;
  updated_at: string;
}

export type CouponType = "percent" | "fixed" | "free_shipping";

export interface CouponPublic {
  code:            string;
  type:            CouponType;
  value:           number | null;
  discount_amount: number;
  min_purchase:    number | null;
}

export interface CouponAdmin {
  id:           string;
  code:         string;
  type:         CouponType;
  value:        number | null;
  stock:        number;
  used_count:   number;
  min_purchase: number | null;
  is_active:    boolean;
  expires_at:   string | null;
  created_at:   string;
  updated_at:   string;
}

export interface SaleRecord {
  id: string;
  product_id: string;
  product_name: string;
  size: string;
  quantity: number;
  sale_price: number;
  cost_price: number;
  channel: SaleChannel;
  payment_method: PaymentMethod;
  order_id: string | null;
  customer_note: string | null;
  created_at: string;
}

export interface ExpenseAdmin {
  id:          string;
  description: string;
  amount:      number;
  date:        string;
  category:    string | null;
  notes:       string | null;
  created_at:  string;
  updated_at:  string;
}

export interface DashboardMetrics {
  period: "today" | "week" | "month" | "all";
  revenue: number;
  cogs: number;
  profit: number;
  expenses_total: number;
  net_profit: number;
  margin_avg: number;
  sales_count: number;
  stock_value_cost: number;
  stock_value_sale: number;
  top_products: Array<{
    name: string;
    units_sold: number;
    profit_total: number;
    margin: number;
  }>;
  low_stock: Array<{
    name: string;
    stock: StockMap;
    total_units: number;
  }>;
  /** Productos publicados que se quedaron sin unidades. */
  sold_out: string[];
  sales_by_day: Array<{
    date: string;
    revenue: number;
    profit: number;
  }>;
}

export interface TransferInfo {
  cbu: string;
  alias: string;
  titular: string;
  amount: number;
}

export interface CreateOrderResponse {
  order_id: string;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_url?: string;
  transfer_info?: TransferInfo;
}

export interface ShippingOption {
  type:       string;
  label:      string;
  days_label: string;
  cost:       number;
}

export interface CartItem {
  product_id: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string | null;
  price: number;
  quantity: number;
  /** Unidades en stock la última vez que se consultó. 0 = agotado. */
  max?: number;
}

/** Respuesta de /api/orders cuando no se pudo crear el pedido. */
export interface OrderErrorBody {
  error: "rate_limit" | "invalid_request" | "shipping" | "address" | "unavailable" | "stock" | "coupon" | "total_changed" | "server";
  message: string;
  product_id?: string;
  size?: string;
  color?: string | null;
  available?: number;
  prices?: Record<string, number>;
}
