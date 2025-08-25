import { Announcement, MaintenanceRequest, Payment, RequestStatus, PaymentStatus, Tenant, Expense, ExpenseCategory, BuildingDetails, PaymentCategory, Role, View, PermissionsConfig, Professional, PaymentMethod } from './types';

export const STORAGE_KEYS = {
    ANNOUNCEMENTS: 'bb_announcements',
    MAINTENANCE: 'bb_maintenance_requests',
    PAYMENTS: 'bb_payments',
    TENANTS: 'bb_tenants',
    EXPENSES: 'bb_expenses',
    BUILDING_DETAILS: 'bb_building_details',
    PERMISSIONS: 'bb_permissions',
    EXPENSE_CATEGORIES: 'bb_expense_categories',
    INCOME_CATEGORIES: 'bb_income_categories',
    PROFESSIONALS: 'bb_professionals',
    MAINTENANCE_REQUEST_TYPES: 'bb_maintenance_request_types',
    PROFESSION_TYPES: 'bb_profession_types',
};

export const INITIAL_PERMISSIONS: PermissionsConfig = {
    [View.Dashboard]: [Role.Admin, Role.Committee, Role.Tenant],
    [View.Announcements]: [Role.Admin, Role.Committee, Role.Tenant],
    [View.Maintenance]: [Role.Admin, Role.Committee, Role.Tenant],
    [View.Payments]: [Role.Admin, Role.Committee],
    [View.Expenses]: [Role.Admin, Role.Committee],
    [View.Reports]: [Role.Admin, Role.Committee],
    [View.Tenants]: [Role.Admin, Role.Committee],
    [View.Settings]: [Role.Admin, Role.Committee],
    [View.Permissions]: [Role.Admin],
    [View.FinancialLedger]: [Role.Admin, Role.Committee],
    [View.CategoryManagement]: [Role.Admin, Role.Committee],
    [View.Professionals]: [Role.Admin, Role.Committee],
};

export const INITIAL_EXPENSE_CATEGORIES: string[] = Object.values(ExpenseCategory);
export const INITIAL_INCOME_CATEGORIES: string[] = Object.values(PaymentCategory);
export const INITIAL_MAINTENANCE_REQUEST_TYPES: string[] = ['תקלה', 'בקשה', 'שאלה', 'בדיקה'];
export const INITIAL_PROFESSION_TYPES: string[] = ['חשמל', 'אינסטלציה', 'גינון', 'תחזוקה כללית', 'תקשורת', 'ספק כללי'];


export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 1,
    title: 'ניקיון חדר אשפה יסודי',
    content: 'דיירים יקרים, ביום רביעי, 24.07.2024, יתבצע ניקיון וחיטוי יסודי של חדר האשפה. אנא הקפידו לפנות את כל האשפה מהבתים עד השעה 08:00 בבוקר. תודה על שיתוף הפעולה!',
    date: '22.07.2024',
  },
  {
    id: 2,
    title: 'בדיקת מערכת כיבוי אש',
    content: 'ביום שני הקרוב תתקיים בדיקה שנתית של מערכת גילוי וכיבוי האש בבניין. ייתכנו אזעקות קצרות במהלך הבדיקה בין השעות 10:00-12:00. אין צורך להיבהל.',
    date: '20.07.2024',
  },
   {
    id: 3,
    title: 'עבודות גינון',
    content: 'שימו לב, צוות הגינון יגיע מחר לטפל בגינה המשותפת. אנא הימנעו מלהשאיר חפצים אישיים באזור הגינה.',
    date: '18.07.2024',
  },
];

export const INITIAL_PROFESSIONALS: Professional[] = [
  { id: 1, name: 'אבי חשמל', profession: 'חשמל', phone: '050-1112222', email: 'avi@electric.com', notes: 'מומחה למערכות חכמות', isDefault: true, files: [] },
  { id: 4, name: 'דני אלקטריק', profession: 'חשמל', phone: '050-5554444', email: 'dani@electric.com', notes: 'זמין 24/7', isDefault: false, files: [] },
  { id: 2, name: 'בני אינסטלציה', profession: 'אינסטלציה', phone: '052-3334444', email: 'beni@plumbing.co.il', isDefault: true, files: [] },
  { id: 3, name: 'גידי גינון', profession: 'גינון', phone: '054-5556666', email: 'gidi@garden.com', notes: 'מגיע בימי שלישי', isDefault: true, files: [] },
  { id: 99, name: 'ספק כללי', profession: 'ספק כללי', phone: 'N/A', email: 'N/A', isDefault: false, files: [] },
];

export const INITIAL_MAINTENANCE_REQUESTS: MaintenanceRequest[] = [
  {
    id: 1,
    apartment: 12,
    requestType: 'תקלה',
    subject: 'נורת תאורה שרופה',
    details: 'נורת תאורה שרופה במסדרון ליד המעלית.',
    field: 'חשמל',
    location: 'קומה 3',
    status: RequestStatus.New,
    date: '22.07.2024',
  },
  {
    id: 2,
    apartment: 5,
    requestType: 'תקלה',
    subject: 'נזילה בתקרת החניון',
    details: 'ישנה נזילה קטנה מטפטפת מתקרת החניון באזור חניה מספר 15.',
    field: 'אינסטלציה',
    location: 'חניון',
    status: RequestStatus.InProgress,
    date: '21.07.2024',
    assignedTo: 2,
  },
  {
    id: 3,
    apartment: 21,
    requestType: 'תקלה',
    subject: 'דלת הכניסה לבניין חורקת',
    details: 'הדלת הראשית של הבניין חורקת באופן חזק בעת פתיחה וסגירה.',
    field: 'תחזוקה כללית',
    location: 'כניסה ראשית',
    status: RequestStatus.Resolved,
    date: '19.07.2024',
  },
    {
    id: 4,
    apartment: 8,
    requestType: 'תקלה',
    subject: 'האינטרקום לא עובד בדירה',
    details: 'לא ניתן לשמוע או לדבר דרך האינטרקום בדירה.',
    field: 'תקשורת',
    location: 'דירה 8',
    status: RequestStatus.New,
    date: '23.07.2024',
  },
];

export const INITIAL_PAYMENTS: Payment[] = [
  { id: 1, apartment: 1, amount: 250, month: '2024-07', status: PaymentStatus.Paid, category: PaymentCategory.Fees },
  { id: 2, apartment: 2, amount: 250, month: '2024-07', status: PaymentStatus.Paid, category: PaymentCategory.Fees },
  { id: 3, apartment: 3, amount: 250, month: '2024-07', status: PaymentStatus.Overdue, category: PaymentCategory.Fees },
  { id: 4, apartment: 4, amount: 250, month: '2024-07', status: PaymentStatus.Paid, category: PaymentCategory.Fees },
  { id: 5, apartment: 5, amount: 250, month: '2024-07', status: PaymentStatus.Paid, category: PaymentCategory.Fees },
  { id: 6, apartment: 6, amount: 250, month: '2024-06', status: PaymentStatus.Overdue, category: PaymentCategory.Fees },
  { id: 7, apartment: 7, amount: 250, month: '2024-07', status: PaymentStatus.Paid, category: PaymentCategory.Fees },
];

export const INITIAL_TENANTS: Tenant[] = [
    { id: 1, apartment: 1, name: 'ישראל ישראלי', phone: '050-1234567', email: 'israel@email.com', role: Role.Admin, password: '1234' },
    { id: 2, apartment: 2, name: 'משה כהן', phone: '052-1234567', email: 'moshe@email.com', role: Role.Committee, password: '1234' },
    { id: 3, apartment: 3, name: 'שרה לוי', phone: '054-1234567', email: 'sara@email.com', role: Role.Tenant, password: '1234' },
    { id: 4, apartment: 4, name: 'דוד דוידי', phone: '053-1234567', email: 'david@email.com', role: Role.Tenant, password: '1234' },
    { id: 5, apartment: 5, name: 'רבקה יצחקי', phone: '058-1234567', email: 'rivka@email.com', role: Role.Tenant, password: '1234' },
    { id: 6, apartment: 6, name: 'אברהם אבינו', phone: '055-1234567', email: 'avraham@email.com', role: Role.Tenant, password: '1234' },
    { id: 7, apartment: 7, name: 'לאה אימנו', phone: '055-7654321', email: 'leah@email.com', role: Role.Committee, password: '1234' },
];

export const INITIAL_EXPENSES: Expense[] = [
    { id: 1, category: ExpenseCategory.Cleaning, description: 'ניקיון חודשי - יולי', amount: 800, date: '01.07.2024', supplier: 'ספק כללי', manualSupplierName: 'חברת ניקיון בע"מ', invoiceNumber: '1001', dueDate: '15.07.2024', paymentMethod: PaymentMethod.BankTransfer, files: [] },
    { id: 2, category: ExpenseCategory.Gardening, description: 'טיפול בגינה', amount: 450, date: '05.07.2024', supplier: 'גידי גינון', paymentMethod: PaymentMethod.Cash, files: [] },
    { id: 3, category: ExpenseCategory.Maintenance, description: 'תיקון דלת כניסה', amount: 300, date: '19.07.2024', supplier: 'ספק כללי', manualSupplierName: 'תיקון כללי', invoiceNumber: 'INV-556', paymentMethod: PaymentMethod.CreditCard, files: [] },
    { id: 4, category: ExpenseCategory.Utilities, description: 'חשבון חשמל משותף', amount: 250, date: '15.07.2024', supplier: 'חברת החשמל', dueDate: '30.07.2024', paymentMethod: PaymentMethod.BankTransfer, files: [] },
    { id: 5, category: ExpenseCategory.Management, description: 'דמי ניהול חודשיים', amount: 1200, date: '10.07.2024', supplier: 'חברת ניהול נכסים', paymentMethod: PaymentMethod.BankTransfer, notes: 'תשלום קבוע', files: [] },
];

export const INITIAL_BUILDING_DETAILS: BuildingDetails = {
  address: 'הנשיא',
  buildingNumber: '15',
  city: 'חיפה',
  totalApartments: 24,
};