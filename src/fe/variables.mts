type STAGE = "prod" | "dev";

const VARIABLES: Record<STAGE, Record<string, string>> = {
    dev: {
        STAGE: "dev",
        VAJ_APPLICATION_URL: "http://localhost:1230"
    },
    prod: {}
};

export function getGlobalVariable(key: string) {
    const stage = (import.meta as any).env.MODE as STAGE;
    return VARIABLES[stage]?.[key] ?? null;
}