/*
 * @wawjs/ai-ngx: Angular components of the IT Kamianets AI Framework (AI ITKP).
 * https://ai.itkamianets.com/packages/ai-ngx
 */

export { AiAgentStore, aiConnectedGuard, provideAiAgent, AI_AGENT_CONFIG, type AiAgentConfig } from './src/lib/agent-store';
export { AiChatComponent } from './src/lib/chat/chat.component';
export { AiProjectsComponent, groupSessions, PROJECT_NAME_MAX, type ProjectGroup } from './src/lib/projects/projects.component';
export { AiConnectComponent, isAgentAddress } from './src/lib/connect/connect.component';
export { AI_NGX_UA } from './src/lib/i18n';
