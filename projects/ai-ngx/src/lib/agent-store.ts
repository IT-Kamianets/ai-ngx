import { computed, inject, Injectable, InjectionToken, signal, type Provider } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AgentClient, type AgentInfo, type Connection } from '@wawjs/ai-client';

export interface AiAgentConfig {
	/** Names the saved connection in this device's storage: `<storageKey>.connection`. Use your app id. */
	storageKey: string;
	/** The address the connect form suggests, such as http://127.0.0.1:53011 or /agents/my-agent. */
	defaultUrl?: string;
	/** Where aiConnectedGuard sends a visitor without a connection. Default /connect. */
	connectPath?: string;
}

export const AI_AGENT_CONFIG = new InjectionToken<AiAgentConfig>('AI_AGENT_CONFIG', {
	factory: () => ({ storageKey: 'ai-app' }),
});

/** Sets the storage key, default address and connect page of the agent connection. */
export function provideAiAgent(config: AiAgentConfig): Provider {
	return { provide: AI_AGENT_CONFIG, useValue: config };
}

interface SavedConnection {
	url: string;
	token: string;
}

/**
 * The agent the app talks to: the saved connection, its client and the agent's info. The token is kept
 * in this device's storage only and is sent nowhere but to the agent.
 */
@Injectable({ providedIn: 'root' })
export class AiAgentStore {
	readonly config = inject(AI_AGENT_CONFIG);
	private readonly key = `${this.config.storageKey}.connection`;
	private readonly saved = signal<SavedConnection | null>(this.load());
	private readonly agentInfo = signal<AgentInfo | null>(null);

	/** The remembered connection, to fill the connect form. */
	readonly connection = this.saved.asReadonly();
	/** The agent's info, once a connection was checked in this run. */
	readonly info = this.agentInfo.asReadonly();
	readonly connected = computed(() => this.agentInfo() !== null);
	readonly client = computed(() => {
		const connection = this.saved();
		return connection && this.agentInfo() ? new AgentClient(connection) : null;
	});

	/** Checks a connection with GET /v1/info and remembers it when the agent answers compatibly. */
	async connect(connection: Connection & { token?: string }): Promise<AgentInfo> {
		const client = new AgentClient(connection);
		const info = await client.info();
		const normalized = { url: client.url, token: (connection.token ?? '').trim() };
		this.store(normalized);
		this.saved.set(normalized);
		this.agentInfo.set(info);
		return info;
	}

	/** Reconnects with the remembered connection, for a reload on a deep link. */
	async resume(): Promise<boolean> {
		const connection = this.saved();
		if (!connection) return false;
		try {
			await this.connect(connection);
			return true;
		} catch {
			return false;
		}
	}

	/** Leaves the agent but keeps the saved connection to fill the form. */
	disconnect(): void {
		this.agentInfo.set(null);
	}

	/** Forgets the saved address and token on this device. */
	forget(): void {
		this.store(null);
		this.saved.set(null);
		this.agentInfo.set(null);
	}

	private load(): SavedConnection | null {
		try {
			const raw = globalThis.localStorage?.getItem(this.key);
			if (!raw) return null;
			const value = JSON.parse(raw) as Partial<SavedConnection>;
			return typeof value.url === 'string' && typeof value.token === 'string' ? { url: value.url, token: value.token } : null;
		} catch {
			return null;
		}
	}

	private store(connection: SavedConnection | null): void {
		try {
			if (connection) globalThis.localStorage?.setItem(this.key, JSON.stringify(connection));
			else globalThis.localStorage?.removeItem(this.key);
		} catch {
			// Storage can be blocked (private windows, some webviews): the app still works for this run.
		}
	}
}

/** Pages that talk to the agent need a checked connection; a reload resumes the saved one. */
export const aiConnectedGuard: CanActivateFn = async (_route, state) => {
	// inject() works only before the first await of a guard.
	const agent = inject(AiAgentStore);
	const router = inject(Router);
	if (agent.connected() || (await agent.resume())) return true;
	return router.createUrlTree([agent.config.connectPath ?? '/connect'], { queryParams: { next: state.url } });
};
