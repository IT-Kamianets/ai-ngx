import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { type AgentClient, describeError, type Project, type SessionSummary } from '@wawjs/ai-client';
import { TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { ButtonDirective, ConfirmService, InputComponent } from '@wawjs/ngx-ui';

/** The longest project name the agent accepts. */
export const PROJECT_NAME_MAX = 120;

export interface ProjectGroup {
	project: Project;
	sessions: SessionSummary[];
}

const byUpdatedDesc = (a: SessionSummary, b: SessionSummary) => b.updatedAt.localeCompare(a.updatedAt);

/** Splits sessions into their projects (by name) and the sessions in no project. */
export function groupSessions(projects: readonly Project[], sessions: readonly SessionSummary[]): { groups: ProjectGroup[]; unsorted: SessionSummary[] } {
	const known = new Set(projects.map((p) => p.id));
	const groups = [...projects]
		.sort((a, b) => a.name.localeCompare(b.name))
		.map((project) => ({ project, sessions: sessions.filter((s) => s.projectId === project.id).sort(byUpdatedDesc) }));
	const unsorted = sessions.filter((s) => !s.projectId || !known.has(s.projectId)).sort(byUpdatedDesc);
	return { groups, unsorted };
}

/** Which project form is open: a new project, or renaming one. */
type Editing = { kind: 'new' } | { kind: 'rename'; projectId: string } | null;

/**
 * The agent's projects with their sessions: new project, rename, delete (its sessions stay), new
 * session in a project, move a session, delete a session. Projects live on the agent, so the terminal
 * and every app see the same ones.
 */
@Component({
	selector: 'ai-projects',
	imports: [DatePipe, NgTemplateOutlet, FormField, ButtonDirective, InputComponent, TranslateDirective],
	templateUrl: './projects.component.html',
	styleUrl: './projects.component.scss',
})
export class AiProjectsComponent {
	readonly client = input.required<AgentClient>();
	/** Shown under the heading. */
	readonly agentName = input('');
	/** Session links point at sessionPath + id; a plain click emits open instead, for the app's router. */
	readonly sessionPath = input('/session/');
	/** The model new sessions run on (an id from AgentClient.models()); empty for the agent's default. */
	readonly model = input('');

	/** A session to open: an existing one clicked, or a new one just created. */
	readonly open = output<string>();

	private readonly confirm = inject(ConfirmService);
	private readonly translate = inject(TranslateService);

	protected readonly projects = signal<Project[] | null>(null);
	protected readonly sessions = signal<SessionSummary[] | null>(null);
	protected readonly loadError = signal<string | null>(null);
	protected readonly actionError = signal<string | null>(null);
	/** The project a new session is being created in ('' for none). */
	protected readonly creatingIn = signal<string | null>(null);
	protected readonly saving = signal(false);
	protected readonly editing = signal<Editing>(null);
	protected readonly renamingId = computed(() => {
		const editing = this.editing();
		return editing?.kind === 'rename' ? editing.projectId : null;
	});
	protected readonly loading = computed(() => (this.sessions() === null || this.projects() === null) && !this.loadError());
	protected readonly grouped = computed(() => groupSessions(this.projects() ?? [], this.sessions() ?? []));
	protected readonly empty = computed(() => this.grouped().groups.length === 0 && this.grouped().unsorted.length === 0);

	private readonly nameModel = signal({ name: '' });
	protected readonly nameForm = form(this.nameModel, (path) => {
		required(path.name, { message: 'Give the project a name.' });
		maxLength(path.name, PROJECT_NAME_MAX, { message: `Use up to ${PROJECT_NAME_MAX} characters.` });
	});

	constructor() {
		effect(() => {
			this.client();
			untracked(() => void this.reload());
		});
	}

	/** Reads projects and sessions again, for example after a turn or a change elsewhere. */
	async reload(): Promise<void> {
		this.loadError.set(null);
		try {
			const client = this.client();
			const [projects, sessions] = await Promise.all([client.listProjects(), client.listSessions()]);
			this.projects.set(projects.projects);
			this.sessions.set(sessions.sessions);
		} catch (error) {
			this.loadError.set(describeError(error));
		}
	}

	protected startNew(): void {
		this.nameModel.set({ name: '' });
		this.editing.set({ kind: 'new' });
	}

	protected startRename(project: Project): void {
		this.nameModel.set({ name: project.name });
		this.editing.set({ kind: 'rename', projectId: project.id });
	}

	protected cancelEdit(): void {
		this.editing.set(null);
	}

	protected async saveName(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const editing = this.editing();
		if (!editing) return;
		await submit(this.nameForm, async (fields) => {
			const name = fields().value().name.trim();
			await this.run(async () => {
				if (editing.kind === 'new') await this.client().createProject({ name });
				else await this.client().updateProject(editing.projectId, { name });
				this.editing.set(null);
			});
			return undefined;
		});
	}

	protected remove(project: Project): void {
		this.confirm.confirm({
			header: this.t('Delete project?'),
			message: `${project.name}: ${this.t(project.sessionCount ? 'its sessions stay on the agent and move to "Not in a project".' : 'it has no sessions.')}`,
			acceptLabel: this.t('Delete'),
			rejectLabel: this.t('Cancel'),
			acceptType: 'danger',
			accept: () => void this.run(() => this.client().deleteProject(project.id)),
		});
	}

	protected removeSession(session: SessionSummary): void {
		this.confirm.confirm({
			header: this.t('Delete session?'),
			message: `${session.title || this.t('Untitled session')}: ${this.t('its messages are deleted on the agent.')}`,
			acceptLabel: this.t('Delete'),
			rejectLabel: this.t('Cancel'),
			acceptType: 'danger',
			accept: () => void this.run(() => this.client().deleteSession(session.id)),
		});
	}

	/** Creates a session on the agent, in the project, and opens it. */
	protected async newSession(projectId: string | null): Promise<void> {
		if (this.creatingIn() !== null) return;
		this.creatingIn.set(projectId ?? '');
		this.actionError.set(null);
		try {
			const session = await this.client().createSession({
				...(projectId ? { projectId } : {}),
				...(this.model() ? { model: this.model() } : {}),
			});
			this.open.emit(session.id);
		} catch (error) {
			this.actionError.set(describeError(error));
		} finally {
			this.creatingIn.set(null);
		}
	}

	protected move(session: SessionSummary, event: Event): void {
		const value = (event.target as HTMLSelectElement).value;
		void this.run(() => this.client().updateSession(session.id, { projectId: value || null }));
	}

	protected openLink(id: string, event: MouseEvent): void {
		if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		this.open.emit(id);
	}

	protected t(text: string): string {
		return this.translate.translate(text)();
	}

	protected sessionCount(count: number): string {
		return count === 1 ? this.t('1 session') : `${count} ${this.t('sessions')}`;
	}

	protected messages(count: number): string {
		return count === 1 ? this.t('1 message') : `${count} ${this.t('messages')}`;
	}

	private async run(action: () => Promise<unknown>): Promise<void> {
		this.saving.set(true);
		this.actionError.set(null);
		try {
			await action();
			await this.reload();
		} catch (error) {
			this.actionError.set(describeError(error));
		} finally {
			this.saving.set(false);
		}
	}
}
