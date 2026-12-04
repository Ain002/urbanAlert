import { ref } from 'vue';
import type { Compte } from '@/types/ville';

export interface AgentSession {
  id: string;
  utilisateur: string;
  commune_id: string;
}

const SESSION_KEY = 'urbanAlert.agent';

function estSessionAgent(value: unknown): value is AgentSession {
  if (typeof value !== 'object' || value === null) return false;

  const session = value as Record<string, unknown>;
  return (
    typeof session.id === 'string'
    && typeof session.utilisateur === 'string'
    && typeof session.commune_id === 'string'
  );
}

function lireSession(): AgentSession | null {
  const stored = sessionStorage.getItem(SESSION_KEY);
  if (!stored) return null;

  try {
    const parsed: unknown = JSON.parse(stored);
    if (estSessionAgent(parsed)) return parsed;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }

  sessionStorage.removeItem(SESSION_KEY);
  return null;
}

export const agentSession = ref<AgentSession | null>(lireSession());

export function ouvrirSession(compte: Compte): void {
  const session: AgentSession = {
    id: compte.id,
    utilisateur: compte.utilisateur,
    commune_id: compte.commune_id,
  };

  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  agentSession.value = session;
}

export function fermerSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
  agentSession.value = null;
}
