import type { DiffFile } from "./DiffReview.js";

// ストーリーとテストで共有する差分の見本
export const sampleFiles: DiffFile[] = [
  {
    id: "refunds",
    path: "src/billing/refunds.ts",
    title: "返金のルールを直す",
    hunks: [
      {
        id: "refunds-limits",
        title: "LIMITS",
        lines: [
          { type: "context", oldNumber: 12, newNumber: 12, content: "export const LIMITS = {" },
          { type: "add", newNumber: 13, content: "  windowDays: 45," },
          { type: "context", oldNumber: 13, newNumber: 14, content: "  autoRefundMax: 150," },
          { type: "context", oldNumber: 14, newNumber: 15, content: "};" },
        ],
      },
      {
        id: "refunds-refund",
        title: "refund(order)",
        lines: [
          { type: "context", oldNumber: 28, newNumber: 28, content: "export function refund(order: Order) {" },
          { type: "remove", oldNumber: 29, content: "  if (order.damaged) return hold(order)" },
          { type: "add", newNumber: 29, content: "  if (order.damaged && isSmall(order)) {" },
          { type: "add", newNumber: 30, content: "    return issue(order, 'damaged')" },
          { type: "add", newNumber: 31, content: "  }" },
          { type: "context", oldNumber: 30, newNumber: 32, content: "  return review(order)" },
        ],
      },
    ],
  },
  {
    id: "approval",
    path: "src/billing/approval.ts",
    hunks: [
      {
        id: "approval-needs",
        title: "needsApproval(order)",
        lines: [
          { type: "remove", oldNumber: 42, content: "  return order.total > 1000" },
          { type: "add", newNumber: 42, content: "  return order.total > LIMITS.approvalOver" },
        ],
      },
    ],
  },
];
