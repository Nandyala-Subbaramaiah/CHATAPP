import { apiClient } from "./apiClient";

export function createOrder(items) {
  return apiClient("/orders/", {
    method: "POST",
    body: JSON.stringify({
      items: items.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      })),
    }),
  });
}

export function getMyOrders() {
  return apiClient("/orders/");
}
