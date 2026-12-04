import { NgTemplateOutlet } from '@angular/common';
import {
	afterNextRender,
	Component,
	computed,
	DestroyRef,
	effect,
	ElementRef,
	inject,
	Injector,
	input,
	output,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import {
	addError,
	addUserMessage,
	AgentApiError,
	type AgentClient,
	applyEvent,
	compactInput,
	ContractError,
	describeError,
	type DoneEvent,
	emptyTranscript,
	fromSession,
	type Session,
	setApproval,
	type StopItem,
	type ToolItem,
	type Transcript,
} from '@wawjs/ai-client';
import { TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { ButtonDirective } from '@wawjs/ngx-ui';

type Decision = 'approve' | 'remember' | 'deny';

const STOP_TEXT = {
	cancelled: 'Stopped. The reply above is incomplete.',
	error: 'The turn ended with an error.',
	max_steps: 'Stopped at the step limit. Send a message to continue.',
} as const;

/**
 * The chat of one session: the saved transcript, streamed replies, tool calls, approvals (Deny, Always
 * for this session, Approve), Stop (or Esc) and a queued message. The page around it shows the title
 * and the way back; this component only needs the client and the session id.
 */
@Component({
	selector: 'ai-chat',
	imports: [FormField, NgTemplateOutlet, ButtonDirective, TranslateDirective],
	templateUrl: './chat.component.html',
	styleUrl: './chat.component.scss',
	host: { '(document:keydown.escape)': 'stop()' },
})
export class AiChatComponent {
	/** The agent, usually AiAgentStore.client(). */
	readonly client = input.required<AgentClient>();
	readonly sessionId = input.required<string>();
	/** The name shown over the agent's messages. */
	readonly agentName = input('Agent');

	/** The session once loaded, for the page title. */
	readonly loaded = output<Session>();
	/** A turn ended (after its done event or a failure), for refreshing lists. */
	readonly turnEnded = output<DoneEvent['stopReason'] | 'failed'>();

	private readonly translate = inject(TranslateService);
	private readonly injector = inject(Injector);
	private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
	private readonly textarea = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');

	protected readonly placeholder = computed(() => this.translate.translate('Message the agent')());
	protected readonly loading = signal(true);
	protected readonly loadError = signal<string | null>(null);
	protected readonly transcript = signal<Transcript>(emptyTranscript);
	protected readonly running = signal(false);
	protected readonly stopping = signal(false);

	private readonly draft = signal({ text: '' });
	protected readonly composer = form(this.draft);
	/** A message written while a turn runs; the API takes one turn at a time, so it waits. */
	protected readonly queued = signal<string | null>(null);
	/** True once a turn has run for ten seconds without asking anything. */
	protected readonly slow = signal(false);
	protected readonly canSend = computed(
		() => !this.loading() && !this.loadError() && this.queued() === null && this.draft().text.trim().length > 0,
	);
	/** The first agent item of every turn carries the agent's name, so its output is marked. */
	protected readonly authorKeys = computed(() => {
		const keys = new Set<string>();
		let previous: string | undefined;
		for (const item of this.transcript().items) {
			if (item.kind !== 'user' && (previous === undefined || previous === 'user')) keys.add(item.key);
			previous = item.kind;
		}
		return keys;
	});
	protected readonly waitingApproval = computed(() =>
		this.transcript().items.some((item) => item.kind === 'tool' && item.approval?.state === 'waiting'),
	);

	/** Index of the first item of the turn sent from this screen, and the height that turn fills. */
	protected readonly turnStart = signal<number | null>(null);
	protected readonly turnHeight = signal(0);
	protected readonly history = computed(() => {
		const start = this.turnStart();
		const items = this.transcript().items;
		return start === null ? items : items.slice(0, start);
	});
	protected readonly latest = computed(() => {
		const start = this.turnStart();
		return start === null ? [] : this.transcript().items.slice(start);
	});
	protected readonly lastKey = computed(() => this.transcript().items.at(-1)?.key);

	private stream: AbortController | null = null;

	constructor() {
		// Leaving the screen closes the stream; the agent then stops the turn, as for a lost client.
		inject(DestroyRef).onDestroy(() => this.stream?.abort());
		effect(() => {
			const id = this.sessionId();
			const client = this.client();
			untracked(() => void this.load(client, id));
		});
	}

	protected stopLabel(item: StopItem): string {
		return this.translate.translate(STOP_TEXT[item.reason])();
	}

	protected compact(input: Record<string, unknown>): string {
		return compactInput(input);
	}

	private async load(client: AgentClient, id: string): Promise<void> {
		this.stream?.abort();
		this.loading.set(true);
		this.loadError.set(null);
		this.turnStart.set(null);
		try {
			const session = await client.getSession(id);
			this.transcript.set(fromSession(session));
			this.loaded.emit(session);
			this.scrollToEnd();
		} catch (error) {
			this.loadError.set(describeError(error));
		} finally {
			this.loading.set(false);
		}
	}

	protected onKeydown(event: KeyboardEvent): void {
		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
			event.preventDefault();
			void this.send();
		}
	}

	protected send(event?: SubmitEvent): void {
		event?.preventDefault();
		const text = this.draft().text.trim();
		if (!text || !this.canSend()) return;
		this.composer.text().value.set('');
		if (this.running()) this.queued.set(text);
		else void this.runTurn(text);
	}

	/** Puts a queued message back into the composer. */
	protected unqueue(): void {
		const text = this.queued();
		this.queued.set(null);
		if (text && !this.draft().text.trim()) this.composer.text().value.set(text);
		this.textarea()?.nativeElement.focus();
	}

	private async runTurn(text: string): Promise<void> {
		const client = this.client();
		// The new turn fills at least the visible height, so the sent message can sit at the top.
		this.turnStart.set(this.transcript().items.length);
		this.turnHeight.set(this.scroller()?.nativeElement.clientHeight ?? 0);
		this.transcript.update((state) => addUserMessage(state, text));
		this.running.set(true);
		this.scrollToLatestUser();

		const controller = new AbortController();
		this.stream = controller;
		let stopReason: DoneEvent['stopReason'] | 'failed' = 'failed';
		this.slow.set(false);
		const slowTimer = setTimeout(() => this.slow.set(true), 10_000);
		try {
			for await (const event of client.sendMessage(this.sessionId(), text, controller.signal)) {
				this.transcript.update((state) => applyEvent(state, event));
				if (event.type === 'done') stopReason = event.stopReason;
			}
			if (stopReason === 'failed') {
				this.transcript.update((state) => addError(state, 'network', 'The connection closed before the turn ended.'));
			}
		} catch (error) {
			if (!controller.signal.aborted) {
				const code = error instanceof ContractError ? 'contract' : error instanceof AgentApiError ? error.code : 'network';
				this.transcript.update((state) => addError(state, code, describeError(error)));
			}
		} finally {
			clearTimeout(slowTimer);
			if (this.stream === controller) this.stream = null;
			const stopped = this.stopping();
			this.running.set(false);
			this.stopping.set(false);
			this.slow.set(false);
			this.turnEnded.emit(stopReason);
			const next = this.queued();
			if (next !== null && !stopped && !controller.signal.aborted) {
				this.queued.set(null);
				void this.runTurn(next);
			} else {
				// After a stop the queued message goes back to the composer instead of running.
				if (next !== null) this.unqueue();
				afterNextRender(() => this.textarea()?.nativeElement.focus(), { injector: this.injector });
			}
		}
	}

	/** Stops the running turn on the agent; its stream then ends with a cancelled done event. */
	protected async stop(): Promise<void> {
		if (!this.running() || this.stopping()) return;
		this.stopping.set(true);
		try {
			await this.client().cancel(this.sessionId());
		} catch {
			// The agent did not take the cancel: close the stream here so the app stops waiting.
			this.stream?.abort();
			this.transcript.update((state) => addError(state, 'network', 'The agent did not confirm the stop.'));
		}
	}

	protected async decide(item: ToolItem, decision: Decision): Promise<void> {
		if (item.approval?.state !== 'waiting') return;
		this.transcript.update((state) => setApproval(state, item.callId, 'sending'));
		try {
			await this.client().approve(this.sessionId(), {
				callId: item.callId,
				approved: decision !== 'deny',
				remember: decision === 'remember' ? true : undefined,
			});
			const result = decision === 'deny' ? 'denied' : decision === 'remember' ? 'remembered' : 'approved';
			this.transcript.update((state) => setApproval(state, item.callId, result));
		} catch (error) {
			this.transcript.update((state) => addError(setApproval(state, item.callId, 'waiting'), 'network', describeError(error)));
		}
	}

	private scrollToEnd(): void {
		afterNextRender(
			() => {
				const element = this.scroller()?.nativeElement;
				if (element) element.scrollTop = element.scrollHeight;
			},
			{ injector: this.injector },
		);
	}

	/** Puts the message just sent at the top of the view; the reply then grows under it. */
	private scrollToLatestUser(): void {
		afterNextRender(
			() => {
				const scroller = this.scroller()?.nativeElement;
				const turn = scroller?.querySelector<HTMLElement>('.turn-latest');
				if (!scroller || !turn) return;
				const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
				const top = turn.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
				scroller.scrollTo({ top: top - 8, behavior: reduce ? 'auto' : 'smooth' });
			},
			{ injector: this.injector },
		);
	}
}
