export interface AccountTokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
}

export interface CompanySessionResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  publicCompanyId: string
}

export interface CompanyAccess {
  publicCompanyId: string
  tradeName: string
  status: string
  relationship: string
  roles: string[]
  passwordProtected: boolean
  /** Logo que devuelve company-management; puede venir vacío si el negocio no ha cargado uno. */
  logoUrl?: string | null
}

export interface LoginRequest {
  email: string
  password: string
}

export interface EnterCompanyRequest {
  password?: string
}

export interface RefreshAccountTokenRequest {
  refreshToken: string
}

export interface Product {
  id: string
  publicProductId: string
  companyId: string
  sku: string
  name: string
  categoryId: string | null
  stockUnitCode: string
  purchaseUnitCode: string
  saleUnitCode: string
  netQuantity: number | null
  netQuantityUnitCode: string | null
  trackingMode: string
  allowNegativeStock: boolean
  status: string
}

export type TrackingMode = 'NONE' | 'LOT' | 'SERIAL' | 'LOT_AND_EXPIRATION' | 'SERIAL_AND_EXPIRATION'

export interface CreateProductRequest {
  sku: string
  name: string
  stockUnitCode: string
  purchaseUnitCode?: string
  saleUnitCode?: string
  netQuantity?: number
  netQuantityUnitCode?: string
  trackingMode: TrackingMode
  allowNegativeStock?: boolean
}

export interface UnitOfMeasure {
  code: string
  name: string
  symbol: string
  dimension: string
  baseUnitCode?: string
  conversionFactor?: number
  decimals?: number
}

export interface Warehouse {
  id: string
  publicWarehouseId?: string
  companyId: string
  scope: string
  branchId: string | null
  code: string
  name: string
  status: string
}

export interface StockAvailability {
  warehouseId: string
  productId: string
  onHand: number
  reserved: number
  available: number
}

export interface StockAvailabilityQuery {
  productId?: string
}

export interface Price {
  productId: string
  amount: number
  currency: string
  updatedAt: string
}

// Listas cerradas, tal como las define documentacion/openapi-sales-v1.yaml.
export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER'
export type SaleStatus = 'PENDING' | 'CONFIRMING' | 'COMPLETED' | 'CANCELLED'
export type SaleChannel = 'MOSTRADOR'

export interface CreateSaleLineRequest {
  productId: string
  quantity: number
}

export interface CreateSalePaymentRequest {
  method: PaymentMethod
  amount: number
  reference?: string
}

export interface CreateSaleRequest {
  warehouseId: string
  lines: CreateSaleLineRequest[]
  payments: CreateSalePaymentRequest[]
}

export interface SaleLine {
  lineNumber: number
  productId: string
  sku: string
  name: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export interface SalePayment {
  method: PaymentMethod
  amount: number
  reference: string | null
}

export interface Sale {
  saleId: string
  folio: string
  channel: SaleChannel
  externalReference: string | null
  status: SaleStatus
  branchId: string
  warehouseId: string
  currency: string
  total: number
  received: number
  change: number
  lines: SaleLine[]
  payments: SalePayment[]
  actorUserId: string
  createdAt: string
  completedAt: string | null
  cancelledAt: string | null
  cancelReason: string | null
}

export interface CancelSaleRequest {
  reason: string
}
