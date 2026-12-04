/**
 * Resolve opencode's stored GitHub Copilot credential the same way the
 * built-in Copilot provider does, so this plugin never asks the user for a
 * separate token:
 *
 *   connection = ctx.integration.connection.active("github-copilot")
 *   credential = ctx.integration.connection.resolve(connection)
 *   // credential: { type: "oauth", refresh === access, metadata: {...} }
 *
 * baseURL resolution mirrors the built-in (`copilotBaseURL`):
 *   metadata.apiEndpoint (e.g. https://api.business.githubcopilot.com)
 *   ?? https://copilot-api.<enterpriseUrl host> (GHES)
 *   ?? https://api.githubcopilot.com
 */
export declare const DEFAULT_BASE_URL: "https://api.githubcopilot.com";
export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
export interface CopilotCredentials {
    readonly token: string;
    readonly baseURL: string;
}
/** Pure: metadata -> baseURL. Exported for tests. */
export declare function copilotBaseURLFromMetadata(metadata: unknown): string;
interface CredentialLike {
    readonly type?: unknown;
    readonly refresh?: unknown;
    readonly access?: unknown;
    readonly metadata?: unknown;
}
/** Pure: credential -> credentials. Exported for tests. */
export declare function copilotCredentialsFromCredential(credential: CredentialLike | undefined): CopilotCredentials | undefined;
export interface IntegrationLike<Connection = unknown> {
    readonly connection: {
        readonly active: (integrationID: string) => Promise<Connection | undefined>;
        readonly resolve: (connection: Connection) => Promise<CredentialLike | undefined>;
    };
}
/**
 * Resolve credentials from an opencode plugin context. Returns undefined
 * when Copilot is not connected (or the stored credential is not an OAuth
 * credential) instead of throwing — the plugin stays inert until the user
 * runs /connect.
 */
export declare function resolveCopilotCredentials<Connection>(integration: IntegrationLike<Connection>): Promise<CopilotCredentials | undefined>;
export {};
