export function getApiErrorMessage(error) {
  const data = error?.data ?? error?.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((item) => item.msg || item).join(", ");
  }
  return error?.message || "Something went wrong. Please try again.";
}
