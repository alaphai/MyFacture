
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("myfacture_token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Une erreur est survenue.");
  }

  return data;
}

export function loginUser(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function registerUser(name, email, password) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export function getClients() {
  return apiRequest("/clients");
}

export function createClient(clientData) {
  return apiRequest("/clients", {
    method: "POST",
    body: JSON.stringify(clientData),
  });
}

export function getPayments() {
  return apiRequest("/payments");
}

export function createPayment(paymentData) {
  return apiRequest("/payments", {
    method: "POST",
    body: JSON.stringify(paymentData)
  });
}
