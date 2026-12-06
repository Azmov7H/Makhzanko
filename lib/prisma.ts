// DUMMY PRISMA OBJECT
// This file exists temporarily to prevent build errors in legacy Server Components.
// All pages importing this must be converted to Client Components fetching from the Rust REST API.

function emptyResult(method: string) {
    if (method === "findMany") return [];
    if (method === "count") return 0;
    return null;
}

function model(name: string) {
    return new Proxy({}, {
        get(_target, method) {
            return () => {
                console.warn(`[SPA Migration] Attempted to call prisma.${name}.${String(method)}(). This is a legacy call that must be migrated to the Rust API.`);
                return Promise.resolve(emptyResult(String(method)));
            };
        },
    });
}

export const prisma = new Proxy({}, {
    get(_target, name) {
        return model(String(name));
    },
}) as any;

export const db = prisma;
