import { 
  Calculator, 
  FileText, 
  Receipt, 
  Users, 
  TrendingUp, 
  Package, 
  ClipboardCheck 
} from "lucide-react";
import React from "react";

export type ToolCategory = 'Inventory' | 'Accounting' | 'Payroll' | 'Legal';

export interface Tool {
  id: string;
  name: string;
  description: string;
  longDescription?: string;
  icon: React.ElementType;
  href: string;
  category: ToolCategory;
  status: 'available' | 'coming-soon';
  featured?: boolean;
}

export const TOOLS: Tool[] = [
  {
    id: "production-calculator",
    name: "Production Capacity",
    description: "Calculate how many units you can produce with your current stock.",
    longDescription: "The ultimate lead magnet for manufacturers. Upload your stock sheet, define your recipes, and instantly see your production bottlenecks.",
    icon: Calculator,
    href: "/tools/production-calculator",
    category: "Inventory",
    status: "available",
    featured: true
  },
  {
    id: "invoice-generator",
    name: "Invoice Generator",
    description: "Create professional GHS invoices with proper VAT and branding.",
    icon: FileText,
    href: "/tools/invoice",
    category: "Accounting",
    status: "available"
  },
  {
    id: "payslip-generator",
    name: "Payslip Generator",
    description: "Generate compliant payslips for your employees in seconds.",
    icon: Users,
    href: "/tools/payslip",
    category: "Payroll",
    status: "coming-soon"
  },
  {
    id: "receipt-generator",
    name: "Receipt Generator",
    description: "Quick receipts for cash and MoMo transactions.",
    icon: Receipt,
    href: "/tools/receipt",
    category: "Accounting",
    status: "coming-soon"
  },
  {
    id: "cash-flow-snapshot",
    name: "Cash Flow Snapshot",
    description: "Visualize your monthly ins and outs with simple data entry.",
    icon: TrendingUp,
    href: "/tools/cash-flow",
    category: "Accounting",
    status: "coming-soon"
  },
  {
    id: "inventory-count-sheet",
    name: "Inventory Count Sheet",
    description: "Printable sheets for manual stock takes, organized by category.",
    icon: Package,
    href: "/tools/inventory-count",
    category: "Inventory",
    status: "coming-soon"
  },
  {
    id: "business-registration-checklist",
    name: "Registration Checklist",
    description: "Everything you need to register a business in Ghana (RGD).",
    icon: ClipboardCheck,
    href: "/tools/registration",
    category: "Legal",
    status: "coming-soon"
  }
];
