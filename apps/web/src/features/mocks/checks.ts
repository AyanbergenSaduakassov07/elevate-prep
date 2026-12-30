export type CheckState = "ok" | "warn" | "bad";
export interface DeviceCheck { readonly name: string; readonly state: CheckState; readonly detail: string }
export interface DeviceFacts { readonly storage: boolean; readonly dialog: boolean; readonly online: boolean; readonly width: number }

/** "bad" blocks the start; "warn" is advice. */
export function deviceChecks({ storage, dialog, online, width }: DeviceFacts): readonly DeviceCheck[] {
  return [
    { name: "Saving answers", state: storage ? "ok" : "bad", detail: storage ? "This browser can save your answers on this device." : "Storage is blocked or full. Leave private browsing or allow site data, then check again." },
    { name: "Browser", state: dialog ? "ok" : "bad", detail: dialog ? "Your browser supports the exam workspace." : "Update your browser, then check again." },
    { name: "Connection", state: online ? "ok" : "warn", detail: online ? "You are online." : "You appear to be offline." },
    { name: "Screen size", state: width >= 1024 ? "ok" : "warn", detail: width >= 1024 ? "Wide enough for passage and question side by side." : "A screen at least 1024px wide is recommended for a full mock." },
  ];
}
