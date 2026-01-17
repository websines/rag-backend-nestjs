export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export async function uploadDocument(file: File): Promise<Response> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/documents/upload`, {
    method: "POST",
    body: formData,
  });

  return response;
}

export async function getDocuments(): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}/documents`);
  return response;
}

export async function getDocument(id: string): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}/documents/${id}`);
  return response;
}

export async function deleteDocument(id: string): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
    method: "DELETE",
  });
  return response;
}

export async function queryDocuments(
  question: string,
  documentIds?: string[],
  topK?: number
): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}/rag/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, documentIds, topK }),
  });
  return response;
}

export async function extractFromDocument(id: string): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}/extraction/document/${id}`);
  return response;
}

export async function extractFromText(text: string): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}/extraction/text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  return response;
}

export function connectDocumentEvents(id: string): EventSource {
  return new EventSource(`${API_BASE_URL}/documents/${id}/events`);
}

export async function getHealth(): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}/health`);
  return response;
}