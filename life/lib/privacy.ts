export const PRIVACY_KEY = "ayra-life-privacy-v1";
export const readPrivacy = (value: string | null) => value === "1";
export const encodePrivacy = (hidden: boolean) => hidden ? "1" : "0";
