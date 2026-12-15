/** Correlated window activation on the Desktop parent's private process IPC. */
/** Expected activation failure, with a stable code independent of display text. */
export declare class WindowActivationError extends Error {
    readonly code: string;
    constructor(code: string, message: string);
}
/** Validate the Desktop PID supplied across the process environment. */
export declare function desktopActivationPid(value: string | undefined): string | undefined;
/** Process transport used by the Host; no network listener or renderer receives it. */
export interface WindowActivationTransport {
    readonly connected: boolean;
    send(message: object, callback: (error: Error | null) => void): unknown;
    on(event: 'message', listener: (message: unknown) => void): unknown;
    on(event: 'disconnect', listener: () => void): unknown;
    off(event: 'message', listener: (message: unknown) => void): unknown;
    off(event: 'disconnect', listener: () => void): unknown;
}
/** Create one activation caller; dispose rejects outstanding requests and detaches listeners. */
export declare function windowActivation(transport: WindowActivationTransport, deadlineMs?: number): {
    activate(): Promise<void>;
    dispose(): void;
};
