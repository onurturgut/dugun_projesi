export const passwordLimits = { min: 8, max: 64 } as const;

export const passwordLowercase = /\p{Ll}/u;
export const passwordUppercase = /\p{Lu}/u;
