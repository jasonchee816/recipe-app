export {};

declare global {
    namespace networking {
        type Query = Record<string, string | number | undefined>;

        interface JsonClient {
            get(path: string, query?: Query, signal?: AbortSignal): Promise<unknown>;
        }
    }
}
