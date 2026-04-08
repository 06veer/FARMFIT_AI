export interface AuthSession {
	name?: string;
	email: string;
	userId?: number;
	loginAt: string;
}

const SESSION_KEY = "farmfit_session";
const AUTH_FLAG_KEY = "isLoggedIn";

const safeParse = <T>(value: string | null, fallback: T): T => {
	if (!value) return fallback;
	try {
		return JSON.parse(value) as T;
	} catch {
		return fallback;
	}
};

const emitAuthChange = () => {
	window.dispatchEvent(new Event("auth-change"));
};

export const getCurrentSession = (): AuthSession | null => {
	return safeParse<AuthSession | null>(localStorage.getItem(SESSION_KEY), null);
};

export const isAuthenticated = (): boolean => {
	return Boolean(getCurrentSession()) || localStorage.getItem(AUTH_FLAG_KEY) === "true";
};

export const startAuthSession = (session: Omit<AuthSession, "loginAt">) => {
	const payload: AuthSession = {
		...session,
		loginAt: new Date().toISOString(),
	};

	localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
	localStorage.setItem(AUTH_FLAG_KEY, "true");
	emitAuthChange();
};

export const logoutUser = () => {
	localStorage.removeItem(SESSION_KEY);
	localStorage.removeItem(AUTH_FLAG_KEY);
	emitAuthChange();
};
