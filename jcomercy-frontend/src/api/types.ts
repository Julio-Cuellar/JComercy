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

/** El OpenAPI de company-management devuelve las sucursales en `BranchPage.items`. */
export interface Branch {
  publicBranchId: string
  name?: string
}

export interface Address {
  calle: string
  numeroExterior: string
  numeroInterior?: string
  colonia: string
  codigoPostal: string
  municipioAlcaldia: string
  estado: string
  pais: string
}

export interface CompanyProfile extends RegisteredCompany {
  rfc: string
  taxRegime: string
  incorporationDate: string
  phone: string
  email: string
  website: string
  logoUrl: string
  fiscalAddress: Address
}

export interface BranchProfile {
  publicBranchId: string
  publicCompanyId: string
  name: string
  type: string
  status: string
  phoneNumber: string
  timeZone: string
  domicilio: Address
}

export interface BranchPage {
  items: Branch[]
  page?: {
    limit: number
    nextCursor: string | null
  }
}

export interface LoginRequest {
  email: string
  password: string
}

export interface AccountRegistrationRequest {
  name: string
  owner: {
    firstName: string
    lastName: string
    birthDate: string
    rfc: string
    phoneNumber: string
    email: string
    state: string
    address: string
    password: string
  }
}

export interface RegisteredAccount {
  publicAccountId: string
  name: string
  status: string
}

export interface CreateCompanyRequest {
  legalName: string
  tradeName: string
  rfc: string
  taxRegime: string
  incorporationDate: string
  phone: string
  email: string
  website?: string
  logoUrl?: string
  fiscalAddress: {
    calle: string
    numeroExterior: string
    numeroInterior?: string
    colonia: string
    codigoPostal: string
    municipioAlcaldia: string
    estado: string
    pais: string
  }
}

export interface CompanyOnboardingRequest {
  company: CreateCompanyRequest
  headOffice: {
    name: string
    phoneNumber: string
    address: CreateCompanyRequest['fiscalAddress']
  }
  hasOwnWarehouse: boolean
}

export interface CompanyOnboardingResponse {
  company: RegisteredCompany
  headOffice: { publicBranchId: string; publicCompanyId: string; name: string; type: string; status: string }
  warehouse: { publicWarehouseId: string; scope: string; status: string } | null
}

export interface RegisteredCompany {
  publicCompanyId: string
  publicAccountId: string
  legalName: string
  tradeName: string
  status: string
}

export interface EmployeeInvitationPreview {
  firstName: string
  companyName: string
  roleNames: string[]
  email: string
  accountExists: boolean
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

export type WarehouseType = 'GENERAL' | 'RECEIVING' | 'DISPATCH' | 'TRANSIT' | 'VIRTUAL'

export interface CreateWarehouseRequest {
  scope: 'BRANCH_OWNED' | 'COMPANY_SHARED'
  branchId?: string
  code: string
  name: string
  type: WarehouseType
  defaultWarehouse?: boolean
  address?: string
  phone?: string
  email?: string
  timezone: string
  currency: string
}

export interface CreateBranchWarehouseRequest extends Omit<CreateWarehouseRequest, 'scope' | 'branchId'> {}

export interface GrantBranchAccessRequest {
  branchId: string
  assignedBy: string
}

export interface CreateLocationRequest {
  parentLocationId?: string | null
  code: string
  name?: string
  type: 'INTERNAL' | 'RECEIVING' | 'PICKING' | 'DISPATCH' | 'TRANSIT' | 'SUPPLIER' | 'CUSTOMER' | 'INVENTORY_LOSS' | 'QUARANTINE' | 'CUSTOM'
  capacity?: number
  capacityUnitCode?: string
  kind?: 'SECTION' | 'AISLE' | 'RACK' | 'SHELF' | 'BIN' | 'STORAGE'
}

export interface WarehouseLocation {
  id: string
  publicLocationId?: string
  warehouseId: string
  parentLocationId: string | null
  code: string
  name: string | null
  type: string
  status?: string
  capacity?: number | null
  capacityUnitCode?: string | null
  kind?: 'SECTION' | 'AISLE' | 'RACK' | 'SHELF' | 'BIN' | 'STORAGE'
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

export interface StockBalance {
  id: string
  companyId: string
  branchId: string
  warehouseId: string
  locationId: string
  productId: string
  lotId: string | null
  serialNumber: string | null
  expirationDate: string | null
  inventoryStatus: 'AVAILABLE' | 'QUARANTINED' | 'DAMAGED'
  onHand: number
  reserved: number
  available: number
  unitCost: number | null
  costingMethod: string
  version: number
}

export interface InventoryMovement {
  id: string
  publicMovementId: string
  companyId: string
  branchId: string
  warehouseId: string
  locationId: string
  productId: string
  type: 'RECEIPT' | 'ISSUE' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'TRANSFER_OUT' | 'TRANSFER_IN' | 'RETURN' | 'KIT_BREAKDOWN_OUT' | 'KIT_BREAKDOWN_IN'
  quantity: number
  unitCode: string
  unitCost: number | null
  totalCost: number | null
  lotId: string | null
  serialNumber: string | null
  expirationDate: string | null
  referenceType: string | null
  referenceId: string | null
  reason: string | null
  occurredAt: string
  actorUserId: string
  correlationId: string
  createdAt: string
}

export interface StockOperationRequest {
  warehouseId: string
  locationId: string
  productId: string
  quantity: number
  unitCode: string
  unitCost?: number
  lotId?: string
  serialNumber?: string
  expirationDate?: string
  inventoryStatus?: 'AVAILABLE' | 'QUARANTINED' | 'DAMAGED'
  referenceType?: string
  referenceId?: string
}

export interface AdjustStockRequest extends StockOperationRequest {
  reason: string
  direction: 'IN' | 'OUT'
}

export interface StockOperationResult {
  movement: InventoryMovement
  balance: StockBalance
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
