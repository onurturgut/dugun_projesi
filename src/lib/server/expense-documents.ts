import { Binary, type Db } from "mongodb";
import type { ExpenseRecord } from "../models";
import { HttpError } from "./access";

const types = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export async function readExpenseInput(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    return { fields: await request.json() };
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size || file.size > 4 * 1024 * 1024 || !types.includes(file.type)) {
    throw new HttpError(400, "En fazla 4 MB boyutunda PDF, JPG, PNG veya WebP belgesi seçin.");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const valid = {
    "application/pdf": bytes.subarray(0, 5).equals(Buffer.from("%PDF-")),
    "image/jpeg": bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    "image/png": bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    "image/webp": bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP",
  };
  if (!valid[file.type as keyof typeof valid]) throw new HttpError(400, "Belge içeriği dosya türüyle eşleşmiyor.");
  let fields: unknown;
  try {
    fields = JSON.parse(String(form.get("fields")));
  } catch {
    throw new HttpError(400, "Gider bilgileri okunamadı.");
  }
  const name = file.name.replace(/[\p{Cc}/\\]/gu, "_").slice(0, 150);
  return { fields, attachment: { name, type: file.type, size: file.size }, bytes: new Binary(bytes) };
}

export const expenseDocuments = (database: Db) =>
  database.collection<{ _id: string; bytes: Binary }>("expense_documents");

export async function downloadExpense(database: Db, expense: ExpenseRecord) {
  const document = expense.attachment && await expenseDocuments(database).findOne({ _id: expense.id });
  if (!document || !expense.attachment) throw new HttpError(404, "Gider belgesi bulunamadı.");
  return new Response(new Uint8Array(document.bytes.value()), {
    headers: {
      "Content-Type": expense.attachment.type,
      "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(expense.attachment.name),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
