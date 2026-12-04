let cachedSecret: Uint8Array | null = null;

export function getSecretKey(): Uint8Array {
    if (cachedSecret) return cachedSecret;

    const secretString = process.env.JWT_SECRET;
    if (!secretString) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("JWT_SECRET is not set");
        }
        console.warn("JWT_SECRET is not set; using an insecure development secret.");
        cachedSecret = new TextEncoder().encode("dev_only_insecure_secret_change_me");
    } else {
        cachedSecret = new TextEncoder().encode(secretString);
    }

    return cachedSecret;
}