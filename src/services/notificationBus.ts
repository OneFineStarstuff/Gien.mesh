import { nextSequenceToken } from '../utils/prng.ts';

export type NotificationStreamSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface NotificationStreamEvent {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  severity: NotificationStreamSeverity;
  source:
    | 'SYSTEMIC_RISK_MONITOR'
    | 'GEMINI_REGULATORY_ANALYSIS'
    | 'AGENT_CONTAINMENT'
    | 'GOVERNANCE_MESH'
    | 'SUBMISSION_PACKAGE'
    | 'TELEMETRY_MONITOR';
  sector: string;
  metricName: string;
  breachValue: number | string;
  thresholdCeiling: number | string;
  regulatoryCitation: string;
  mitigationAction?: string;
}

export type PublishNotificationStreamInput = Omit<NotificationStreamEvent, 'id' | 'timestamp'> & {
  id?: string;
  timestamp?: string;
};

type NotificationSubscriber = (events: NotificationStreamEvent[]) => void;

class RealTimeNotificationBus {
  private subscribers = new Set<NotificationSubscriber>();
  private history: NotificationStreamEvent[] = [];

  public publish(input: PublishNotificationStreamInput): NotificationStreamEvent {
    const event: NotificationStreamEvent = {
      ...input,
      id: input.id && input.id.trim().length > 0 ? input.id : nextSequenceToken('BUS'),
      timestamp:
        input.timestamp && input.timestamp.trim().length > 0
          ? input.timestamp
          : new Date().toISOString().slice(11, 19) + ' UTC',
    };

    const isDuplicate = this.history.some(
      existing => existing.id === event.id || (existing.title === event.title && existing.timestamp === event.timestamp)
    );
    if (isDuplicate) return event;

    this.history = [event, ...this.history].slice(0, 100);
    this.notify();
    return event;
  }

  public getHistory(): NotificationStreamEvent[] {
    return this.history;
  }

  public subscribe(callback: NotificationSubscriber): () => void {
    this.subscribers.add(callback);
    callback(this.history);
    return () => {
      this.subscribers.delete(callback);
    };
  }

  public clear(): void {
    this.history = [];
    this.notify();
  }

  private notify(): void {
    for (const cb of this.subscribers) {
      cb(this.history);
    }
  }
}

export const notificationBus = new RealTimeNotificationBus();
