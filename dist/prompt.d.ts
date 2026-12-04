/**
 * Extract the last user prompt (text + whether it carries an image) from a
 * built inference request body — the Responses and Chat Completions shapes
 * that opencode produces. The /auto router needs only this much of the
 * conversation, which is what VS Code sends too.
 */
export interface ExtractedPrompt {
    readonly text: string;
    readonly image: boolean;
}
/** Returns null when the body carries no user prompt at all. */
export declare function extractPromptFromBody(body: unknown): ExtractedPrompt | null;
