export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}${path}`, {
    ...options,
    credentials: "include",
    headers: isFormData ? options.headers : { "Content-Type": "application/json", ...options.headers },
  });
  const body = await response.json();
  if (!response.ok) {
    throw new ApiError(response.status, body.error?.code || "REQUEST_FAILED", body.error?.message || "Request failed");
  }
  return body.data as T;
}
