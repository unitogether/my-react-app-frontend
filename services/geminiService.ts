

import { GoogleGenAI } from "@google/genai";
import { Tenant, Professional, MaintenanceRequest, Expense, Announcement, SearchResult, View } from '../types';

if (!process.env.API_KEY) {
    console.error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const generateAnnouncement = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction: `אתה עוזר ניהול בניין. המשימה שלך היא לכתוב הודעות ברורות, תמציתיות וידידותיות לדיירים על סמך פתקים קצרים.
            הפלט שלך חייב להיות בפורמט הבא, ורק בפורמט הזה:
כותרת: [כותרת קצרה ואינפורמטיבית להודעה]
תוכן: [גוף ההודעה המלא]

השפה צריכה להיות מקצועית אך נגישה.

לדוגמה, אם הקלט הוא "מעלית תקועה, טכנאי יגיע מחר בבוקר", הפלט צריך להיות:
כותרת: תקלה במעלית
תוכן: דיירים יקרים, שימו לב, המעלית אינה פעילה עקב תקלה. טכנאי הוזמן ויגיע לטפל בבעיה מחר בשעות הבוקר. אנו מתנצלים על אי הנוחות ונעדכן בהתפתחויות. תודה על סבלנותכם.`,
        },
    });

    return response.text;
  } catch (error) {
    console.error("Error generating announcement with Gemini:", error);
    return "שגיאה ביצירת ההודעה. אנא נסה שוב מאוחר יותר.";
  }
};

export const generateMaintenanceRequest = async (prompt: string, availableProfessions: string[], availableRequestTypes: string[]): Promise<string> => {
  try {
    const systemInstruction = `אתה עוזר לדיירים לנסח קריאות שירות לוועד הבית. המשימה שלך היא להפוך תיאור קצר של תקלה לניסוח מובנה ומפורט לפי נקודות.
            הפלט צריך לכלול אך ורק את הנקודות הבאות, כל אחת בשורה חדשה: סוג, נושא, תיאור, תחום, מיקום.
            - סוג: יש לבחור את סוג הקריאה המתאים ביותר **אך ורק** מהרשימה הבאה: ${availableRequestTypes.join(', ')}.
            - נושא: כותרת קצרה ותמציתית לתקלה.
            - תיאור: פירוט מנומס של הבעיה.
            - תחום: יש לבחור את התחום המקצועי המתאים ביותר **אך ורק** מהרשימה הבאה: ${availableProfessions.join(', ')}. אם אף תחום לא מתאים במדויק, בחר את הקרוב ביותר.
            - מיקום: המיקום המדויק של התקלה (למשל: לובי, קומה 3 ליד המעלית, חניון תת-קרקעי).

            לדוגמה, אם הקלט הוא "נזילה מהתקרה באמבטיה", ורשימת התחומים היא "אינסטלציה, חשמל, גינון", ורשימת הסוגים היא "תקלה, בקשה", הפלט צריך להיות בפורמט הבא בדיוק:
סוג: תקלה
נושא: נזילת מים בתקרה
תיאור: ברצוני לדווח על נזילת מים מטפטפת מתקרת חדר האמבטיה.
תחום: אינסטלציה
מיקום: חדר אמבטיה בדירה`;
            
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction,
        },
    });

    return response.text;
  } catch (error) {
    console.error("Error generating maintenance request with Gemini:", error);
    return "שגיאה ביצירת תיאור התקלה. אנא נסה שוב מאוחר יותר.";
  }
};

export const generateExpenseDetails = async (prompt: string, availableCategories: string[], availableSuppliers: string[], availablePaymentMethods: string[]): Promise<string> => {
  try {
    const systemInstruction = `You are an intelligent assistant for a building management system. Your task is to parse a natural language sentence in Hebrew about an expense and extract all relevant details into a structured JSON object.

The output must be a valid JSON object and only the JSON object. All fields are optional and should be null if not found in the prompt.

**JSON Output Structure:**
{
  "date": "string | null", // Format: YYYY-MM-DD
  "amount": "number | null",
  "supplierName": "string | null",
  "maintenanceId": "number | null",
  "paymentMethod": "string | null", // Must be one of the available payment methods
  "dueDate": "string | null", // Format: YYYY-MM-DD
  "invoiceNumber": "string | null",
  "description": "string | null",
  "category": "string | null",
  "newCategorySuggestion": "string | null"
}

**Contextual Data:**
- Today's Date (for relative terms like 'היום'): ${new Date().toISOString().split('T')[0]}
- Available Categories: ${availableCategories.join(', ')}
- Available Suppliers: ${availableSuppliers.join(', ')}
- Available Payment Methods: ${availablePaymentMethods.join(', ')}

**Parsing Rules:**
1.  **Dates**: Parse various Hebrew date formats ("dd.mm.yy", "dd/mm/yyyy", "dd.mm.yyyy"). Convert them to YYYY-MM-DD. Assume the current year if not specified.
2.  **Supplier**: Match the supplier name from the prompt to one in the 'Available Suppliers' list. If there's a close match, use it. If 'ספק כללי' is mentioned with a name in quotes or parentheses, return "ספק כללי" for supplierName and the specific name in the description. If no match, return the name as is.
3.  **Payment Method**: Find the closest match from the 'Available Payment Methods' list.
4.  **Category**: Infer the most suitable category from the 'Available Categories' list based on the context. If none fit, set "category" to null and suggest a new one in "newCategorySuggestion".
5.  **Amount**: Extract numerical values for the amount. Ignore currency symbols.
6.  **Maintenance ID**: Look for patterns like "קריאה #3", "תקלה מספר 3", "תקלה 3" and extract the number.
7.  **Description**: Create a short, clear summary of the expense in Hebrew. If not specified, infer it from the prompt.
8.  **Due Date**: If a separate due date (תאריך פירעון) is mentioned (especially for checks/שיק), extract it. If not, and the payment method is not 'שיק', the due date is the same as the expense date.
9.  **Invoice Number**: Look for invoice numbers, possibly preceded by "חשבונית" or "INV".

**Example 1:**
User Prompt: "ב-01.08.25 שולם 500 ש"ח לאבי חשמל עבור תקלה #1 ב-Bit, חשבונית 456"
Output:
{
  "date": "2025-08-01",
  "amount": 500,
  "supplierName": "אבי חשמל",
  "maintenanceId": 1,
  "paymentMethod": "Bit",
  "dueDate": "2025-08-01",
  "invoiceNumber": "456",
  "description": "תשלום לאבי חשמל עבור תיקון תקלה #1",
  "category": "תחזוקה",
  "newCategorySuggestion": null
}

**Example 2:**
User Prompt: "ב 01.08.25 שולם לספק כללי עבור קריאה #3 בשיק ל- 01.09.2025"
Output:
{
  "date": "2025-08-01",
  "amount": null,
  "supplierName": "ספק כללי",
  "maintenanceId": 3,
  "paymentMethod": "שיק",
  "dueDate": "2025-09-01",
  "invoiceNumber": null,
  "description": "תשלום לספק כללי עבור קריאה #3",
  "category": null,
  "newCategorySuggestion": null
}

The entire response must be only the JSON object.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        },
    });
    
    return response.text;
  } catch (error) {
    console.error("Error generating expense details with Gemini:", error);
    return JSON.stringify({ error: "שגיאה ביצירת פרטי ההוצאה. אנא נסה שוב מאוחר יותר." });
  }
};



interface SearchableData {
    tenants: Tenant[];
    professionals: Professional[];
    maintenanceRequests: MaintenanceRequest[];
    expenses: Expense[];
    announcements: Announcement[];
}

export const performGlobalSearch = async (query: string, data: SearchableData): Promise<SearchResult[]> => {
  try {
    const systemInstruction = `You are a smart search assistant for a building management system.
Your task is to search through all provided JSON data based on a user's natural language query and return a structured array of relevant results.

The output must be a valid JSON array of objects, where each object has the following structure:
{
  "type": "string", // Can be 'tenant', 'professional', 'maintenance', 'expense', or 'announcement'
  "id": "number",   // The ID of the found item
  "title": "string",// A clear, concise title for the result
  "snippet": "string", // A short, helpful description of why this result is relevant
  "view": "string" // The corresponding view name: 'tenants', 'professionals', 'maintenance', 'expenses', 'announcements'
}

**Searchable Data Structures:**
- Tenants: ${JSON.stringify(data.tenants.slice(0, 1))}
- Professionals: ${JSON.stringify(data.professionals.slice(0, 1))}
- Maintenance Requests: ${JSON.stringify(data.maintenanceRequests.slice(0, 1))}
- Expenses: ${JSON.stringify(data.expenses.slice(0, 1))} (Also search inside expense.files array for file names)
- Announcements: ${JSON.stringify(data.announcements.slice(0, 1))}

**Instructions:**
1.  Analyze the user's query to understand the intent (e.g., looking for a person, an invoice, a problem).
2.  Search across ALL provided data arrays. A single query might have matches in multiple categories.
3.  If the query mentions a file, invoice, or receipt, search the 'files' array within 'professionals' and 'expenses'. The result should still be of type 'professional' or 'expense', but the snippet should mention the matched file.
4.  For each match, create a result object with the specified structure.
5.  Return an empty array if no results are found.
6.  The entire response must be only the JSON array, without any additional text or markdown.

**Example:**
User Query: "החשבונית של אבי חשמל על תיקון המעלית"
- You find a professional named "אבי חשמל".
- You find an expense linked to "אבי חשמל" with a description about "תיקון המעלית".
- You might find a maintenance request about "תיקון המעלית" assigned to "אבי חשמל".

Expected Output (example):
[
  {
    "type": "expense",
    "id": 123,
    "title": "הוצאה: תיקון מעלית",
    "snippet": "ספק: אבי חשמל, סכום: ₪500. תאריך: 15.07.2024",
    "view": "expenses"
  },
  {
    "type": "professional",
    "id": 1,
    "title": "בעל מקצוע: אבי חשמל",
    "snippet": "תחום: חשמל, טלפון: 050-1112222",
    "view": "professionals"
  },
  {
    "type": "maintenance",
    "id": 45,
    "title": "תקלה: מעלית תקועה",
    "snippet": "נפתחה בתאריך 14.07.2024, שויכה לאבי חשמל",
    "view": "maintenance"
  }
]`;
    
    const requestPayload = `User Query: "${query}"\n\nData:\n${JSON.stringify(data)}`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: requestPayload,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        },
    });

    const textResponse = response.text.trim();
    // Sometimes the model might wrap the JSON in markdown backticks
    const cleanedResponse = textResponse.replace(/^```json\n?/, '').replace(/\n?```$/, '');

    return JSON.parse(cleanedResponse) as SearchResult[];

  } catch (error) {
    console.error("Error performing global search with Gemini:", error);
    // Return an empty array or an array with an error object
    return [];
  }
};

export const generateForwardMessage = async (request: MaintenanceRequest, professional: Professional, additionalPrompt?: string): Promise<string> => {
  try {
    const systemInstruction = `You are a building manager assistant. Your task is to write a clear, concise, and professional message in Hebrew to a professional service provider about a maintenance request.
The message should be polite and contain all the necessary details for the professional to understand the job.
The output must be only the message text.

Here are the details:
- Professional's Name: ${professional.name}
- Request Subject: ${request.subject}
- Request Details: ${request.details}
- Location: ${request.location}
- Apartment Number: ${request.apartment}
- Request Date: ${request.date}

${additionalPrompt ? `Additional instructions for the tone/content: "${additionalPrompt}"` : ''}

Example structure:
שלום ${professional.name},

אנו פונים אליך בנוגע לקריאת שירות חדשה בבניין.
נושא: ${request.subject}
פרטים: ${request.details}
מיקום: ${request.location}, דירה ${request.apartment}

נשמח אם תוכל/י ליצור קשר עם הדייר או איתנו לתאם הגעה בהקדם.
תודה רבה,
ועד הבית.
`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Please generate a message to the professional based on the system instruction.`,
        config: {
            systemInstruction,
        },
    });

    return response.text;
  } catch (error) {
    console.error("Error generating forward message with Gemini:", error);
    return "שגיאה ביצירת ההודעה. אנא נסה שוב מאוחר יותר.";
  }
};