/** Data access for account screens. Payments are mock only: no provider is connected. */
import { PLANS } from "../../data/sample";

export const PAID_PLANS = PLANS.filter((p) => p.priceKzt > 0);

export interface Profile { readonly fullName: string; readonly email: string; readonly city: string; readonly timeZone: string }
export const TIME_ZONES = ["Asia/Almaty", "Asia/Aqtau", "Asia/Aqtobe", "Asia/Atyrau", "Asia/Oral", "Asia/Qostanay", "Asia/Qyzylorda", "Europe/London"] as const;

export const profileErrors = (p: Profile) => ({
  fullName: p.fullName.trim() ? undefined : "Enter your name.",
});
