// Checks the built package: its public API loads, the pure helpers work and every string has Ukrainian.
import '@angular/compiler';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const lib = await import('../dist/ai-ngx/fesm2022/wawjs-ai-ngx.mjs');

test('the public API is there', () => {
	for (const name of ['AiChatComponent', 'AiProjectsComponent', 'AiConnectComponent', 'AiAgentStore', 'aiConnectedGuard', 'provideAiAgent', 'AI_NGX_UA', 'groupSessions', 'isAgentAddress']) {
		assert.ok(lib[name], name);
	}
});

test('groupSessions sorts projects by name and keeps sessions of unknown projects', () => {
	const s = (id, projectId, updatedAt) => ({ id, agent: 'a', model: 'm', createdAt: updatedAt, updatedAt, messageCount: 0, ...(projectId ? { projectId } : {}) });
	const p = (id, name) => ({ schemaVersion: '0.2', id, name, createdAt: '', updatedAt: '', sessionCount: 0 });
	const { groups, unsorted } = lib.groupSessions(
		[p('p2', 'Zoo'), p('p1', 'Apple')],
		[s('a', 'p1', '2026-01-01'), s('b', 'p1', '2026-02-01'), s('c', null, '2026-01-01'), s('d', 'gone', '2026-03-01')],
	);
	assert.deepEqual(groups.map((g) => g.project.name), ['Apple', 'Zoo']);
	assert.deepEqual(groups[0].sessions.map((x) => x.id), ['b', 'a']);
	assert.deepEqual(unsorted.map((x) => x.id), ['d', 'c']);
});

test('isAgentAddress takes http(s) addresses and site paths', () => {
	assert.equal(lib.isAgentAddress('http://127.0.0.1:53011'), true);
	assert.equal(lib.isAgentAddress('/agents/waw-code'), true);
	assert.equal(lib.isAgentAddress('//evil.example'), false);
	assert.equal(lib.isAgentAddress('127.0.0.1:53011'), false);
});

test('every translated string of the templates has Ukrainian', async () => {
	const root = new URL('../projects/ai-ngx/src/lib/', import.meta.url);
	const missing = [];
	for (const dir of await readdir(fileURLToPath(root), { withFileTypes: true })) {
		if (!dir.isDirectory()) continue;
		for (const file of await readdir(join(fileURLToPath(root), dir.name))) {
			if (!file.endsWith('.html')) continue;
			const html = await readFile(new URL(`${dir.name}/${file}`, root), 'utf8');
			for (const m of html.matchAll(/<(\w+)[^>]*\stranslate[\s>][^>]*?>([^<{]+)<\/\1>/g)) {
				const text = m[2].replace(/\s+/g, ' ').trim();
				if (text && !lib.AI_NGX_UA[text]) missing.push(text);
			}
			for (const m of html.matchAll(/\slabel="([^"]+)"/g)) if (!lib.AI_NGX_UA[m[1]]) missing.push(m[1]);
		}
	}
	assert.deepEqual(missing, []);
	for (const value of Object.values(lib.AI_NGX_UA)) assert.ok(!value.includes(String.fromCharCode(0x2014)), 'no em dash');
});
