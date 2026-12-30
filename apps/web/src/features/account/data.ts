/** Data access for account screens. Payments are mock only: no provider is connected. */
import { PLANS, STUDENT } from "../../data/sample";

export type OrderStatus = "paid" | "declined" | "pending";
export interface Order { readonly id: string; readonly date: string; readonly plan: string; readonly amountKzt: number; readonly status: OrderStatus }

export const PAID_PLANS = PLANS.filter((p) => p.priceKzt > 0);

const ORDERS: readonly Order[] = [
  { id: "MOCK-1003", date: "2026-12-20", plan: "Mock pack", amountKzt: 24900, status: "paid" },
  { id: "MOCK-1002", date: "2026-12-19", plan: "Mock pack", amountKzt: 24900, status: "declined" },
  { id: "MOCK-1001", date: "2026-12-01", plan: "Season pass", amountKzt: 39900, status: "pending" },
];

export interface Profile { readonly fullName: string; readonly email: string; readonly city: string; readonly timeZone: string }
export const TIME_ZONES = ["Asia/Almaty", "Asia/Aqtobe", "Europe/London"];

export const profileErrors = (p: Profile) => ({
  fullName: p.fullName.trim() ? undefined : "Enter your name.",
  city: p.city.trim() ? undefined : "Enter your city.",
});

export async function getOrders(): Promise<readonly Order[]> {
  return ORDERS;
}

export async function getProfile(): Promise<Profile> {
  return { fullName: STUDENT.fullName, email: STUDENT.email, city: STUDENT.city, timeZone: "Asia/Almaty" };
}
