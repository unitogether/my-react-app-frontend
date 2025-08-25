

export enum View {
  Dashboard = 'dashboard',
  Announcements = 'announcements',
  Maintenance = 'maintenance',
  Payments = 'payments',
  Tenants = 'tenants',
  Expenses = 'expenses',
  Reports = 'reports',
  Settings = 'settings',
  Permissions = 'permissions',
  FinancialLedger = 'financialLedger',
  CategoryManagement = 'categoryManagement',
  Professionals = 'professionals',
}

export enum Role {
  Admin = 'אדמין',
  Committee = 'ועד',
  Tenant = 'דייר',
}

export enum RequestStatus {
  New = 'חדשה',
  Forwarded = 'העברה לטיפול',
  InProgress = 'בטיפול',
  Resolved = 'טופלה',
}

export interface MaintenanceRequest {
  id: number;
  apartment: number;
  subject: string;
  details: string;
  requestType: string;
  field: string;
  location: string;
  status: RequestStatus;
  date: string;
  assignedTo?: number;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  date: string;
}

export enum PaymentStatus {
  Paid = 'שולם',
  Overdue = 'בפיגור',
}

export enum PaymentCategory {
    Fees = 'דמי ועד בית',
    Improvements = 'שיפורים בבניין',
}

export interface Payment {
  id: number;
  apartment: number;
  amount: number;
  month: string;
  status: PaymentStatus;
  category: string;
}

export interface Tenant {
    id: number;
    apartment: number;
    name: string;
    phone: string;
    email: string;
    role: Role;
    password?: string;
    mustChangePassword?: boolean;
}

export enum ExpenseCategory {
    Cleaning = 'ניקיון',
    Gardening = 'גינון',
    Maintenance = 'תחזוקה',
    Utilities = 'חשבונות (מים, חשמל)',
    Management = 'דמי ניהול',
    Other = 'שונות',
}

export enum PaymentMethod {
    Check = 'שיק',
    Cash = 'מזומן',
    CreditCard = 'אשראי',
    Bit = 'Bit',
    BankTransfer = 'העברה בנקאית',
    Other = 'אחר',
}

export interface ProfessionalFile {
  name: string;
  type: string;
  dataUrl: string; // base64 encoded file
}

export interface Expense {
    id: number;
    category: string;
    description: string;
    amount: number;
    date: string; // Stored as DD.MM.YYYY
    supplier?: string;
    manualSupplierName?: string;
    invoiceNumber?: string;
    dueDate?: string; // Stored as DD.MM.YYYY
    paymentMethod?: PaymentMethod;
    notes?: string;
    files?: ProfessionalFile[];
    noInvoiceReason?: string;
    maintenanceId?: number;
}

export interface BuildingDetails {
    address: string;
    buildingNumber: string;
    city: string;
    totalApartments: number;
}

export interface Professional {
  id: number;
  name: string;
  profession: string;
  phone: string;
  email: string;
  notes?: string;
  isDefault?: boolean;
  files?: ProfessionalFile[];
}

export type PermissionsConfig = { [key in View]: Role[] };

export type SearchResultType = 'tenant' | 'professional' | 'maintenance' | 'expense' | 'announcement';

export interface SearchResult {
    type: SearchResultType;
    id: number;
    title: string;
    snippet: string;
    view: View;
}