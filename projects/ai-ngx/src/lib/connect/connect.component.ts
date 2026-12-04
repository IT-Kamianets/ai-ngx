import { Component, inject, input, output, signal } from '@angular/core';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { type AgentInfo, describeError } from '@wawjs/ai-client';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { ButtonDirective, InputComponent } from '@wawjs/ngx-ui';
import { AiAgentStore } from '../agent-store';

interface ConnectModel {
	url: string;
	token: string;
}

/** A full http(s) address, or a path on this site such as /agents/my-agent. */
export function isAgentAddress(value: string): boolean {
	const trimmed = value.trim();
	if (/^\/(?!\/)/.test(trimmed)) return true;
	try {
		const url = new URL(trimmed);
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

/**
 * Connects to an agent with its address and token (checked with GET /v1/info), then shows the agent,
 * its model and its tools. Put a hint on how to start the agent inside the element.
 */
@Component({
	selector: 'ai-connect',
	imports: [FormField, ButtonDirective, InputComponent, TranslateDirective],
	templateUrl: './connect.component.html',
	styleUrl: './connect.component.scss',
})
export class AiConnectComponent {
	/** Ask for a token. Turn off for agents behind a server that authorizes another way. */
	readonly tokenRequired = input(true);

	/** The agent answered; it is now AiAgentStore.client(). */
	readonly connected = output<AgentInfo>();
	/** "Open projects" on the connected card. */
	readonly continue = output<void>();

	protected readonly agent = inject(AiAgentStore);
	protected readonly error = signal<string | null>(null);
	protected readonly busy = signal(false);

	private readonly model = signal<ConnectModel>({
		url: this.agent.connection()?.url ?? this.agent.config.defaultUrl ?? 'http://127.0.0.1:53011',
		token: this.agent.connection()?.token ?? '',
	});

	protected readonly connectForm = form(this.model, (path) => {
		required(path.url, { message: 'Enter the agent address.' });
		validate(path.url, ({ value }) =>
			value() && !isAgentAddress(value()) ? { kind: 'url', message: 'Use a full address, such as http://127.0.0.1:53011.' } : undefined,
		);
		required(path.token, { message: 'Paste the token the agent printed.', when: () => this.tokenRequired() });
	});

	protected async connect(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		this.error.set(null);
		await submit(this.connectForm, async (fields) => {
			this.busy.set(true);
			try {
				this.connected.emit(await this.agent.connect(fields().value()));
			} catch (error) {
				this.error.set(describeError(error));
			} finally {
				this.busy.set(false);
			}
			return undefined;
		});
	}

	protected change(): void {
		this.agent.disconnect();
	}

	protected forget(): void {
		this.agent.forget();
		this.model.set({ url: this.agent.config.defaultUrl ?? 'http://127.0.0.1:53011', token: '' });
	}
}
