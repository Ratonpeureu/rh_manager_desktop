import { api ,buildUrl,ApiError,getToken } from '@/lib/api'




// ═══════════════════════════════════════════════════════════════════════
// DB CONNECT (import / migration)
// ═══════════════════════════════════════════════════════════════════════
const DBC_TASK_PATH = "/db_connect/task-result";

export async function dbTypes() {
    return api("/db_connect/db-types", { taskResultPath: DBC_TASK_PATH });
}

export async function dbTestConnection(payload: Record<string, any>) {
    return api("/db_connect/test-connection", {
        method: "POST",
        body: payload,
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbTestQuery(payload: Record<string, any>) {
    return api("/db_connect/test-query", {
        method: "POST",
        body: payload,
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbTestMongo(uri: string) {
    return api("/db_connect/test-mongo-connection", {
        method: "POST",
        body: { uri },
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbTestSsh(payload: Record<string, any>) {
    return api("/db_connect/test-ssh-connection", {
        method: "POST",
        body: payload,
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbImportFile(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    return api("/db_connect/import-file", {
        method: "POST",
        formData: fd,
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbImportFromDb(payload: Record<string, any>) {
    return api("/db_connect/import-from-db", {
        method: "POST",
        body: payload,
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbImportFromSsh(payload: Record<string, any>) {
    return api("/db_connect/import-from-ssh", {
        method: "POST",
        body: payload,
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbMigrate(payload: Record<string, any>) {
    return api("/db_connect/migrate-data", {
        method: "POST",
        body: payload,
        taskResultPath: DBC_TASK_PATH,
    });
}

export async function dbImportEncrypted(
    payload: Record<string, any>,
    entrepriseId: string,
) {
    return api("/db_connect/import-encrypted", {
        method: "POST",
        body: payload,
        query: { entreprise_id: entrepriseId },
        taskResultPath: DBC_TASK_PATH,
    });
}
