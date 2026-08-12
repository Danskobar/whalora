import { DEMO_ALERTS } from "../data/demoData";
import type { AppAlert } from "../types";

type Listener = (alerts: AppAlert[]) => void;

class NotificationStore {
  private alerts: AppAlert[] = [...DEMO_ALERTS];
  private listeners = new Set<Listener>();

  getAll(): AppAlert[] {
    return this.alerts;
  }

  push(alert: AppAlert) {
    this.alerts = [alert, ...this.alerts];
    this.listeners.forEach((l) => l(this.alerts));
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const notificationStore = new NotificationStore();
