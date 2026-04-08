export interface StoredUser {
	name: string;
	email: string;
	password: string;
	createdAt: string;
}

export interface AuthSession {
	name: string;
	email: string;
	loginAt: string;
}

const USERS_KEY = "farmfit_users";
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

export const getStoredUsers = (): StoredUser[] => {
	return safeParse<StoredUser[]>(localStorage.getItem(USERS_KEY), []);
};

export const getCurrentSession = (): AuthSession | null => {
	return safeParse<AuthSession | null>(localStorage.getItem(SESSION_KEY), null);
};

export const isAuthenticated = (): boolean => {
	return Boolean(getCurrentSession()) || localStorage.getItem(AUTH_FLAG_KEY) === "true";
};

export const registerUser = (
	name: string,
	email: string,
	password: string
): { ok: boolean; message: string } => {
	const normalizedEmail = email.trim().toLowerCase();
	const users = getStoredUsers();

	const alreadyExists = users.some((user) => user.email.toLowerCase() === normalizedEmail);
	if (alreadyExists) {
		return { ok: false, message: "An account with this email already exists." };
	}

	const newUser: StoredUser = {
		name: name.trim(),
		email: normalizedEmail,
		password,
		createdAt: new Date().toISOString(),
	};

	localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
	return { ok: true, message: "Account created successfully." };
};

export const loginUser = (email: string, password: string): { ok: boolean; message: string } => {
	const normalizedEmail = email.trim().toLowerCase();
	const users = getStoredUsers();

	const foundUser = users.find(
		(user) => user.email.toLowerCase() === normalizedEmail && user.password === password
	);

	if (!foundUser) {
		return { ok: false, message: "Invalid email or password." };
	}

	const session: AuthSession = {
		name: foundUser.name,
		email: foundUser.email,
		loginAt: new Date().toISOString(),
	};

	localStorage.setItem(SESSION_KEY, JSON.stringify(session));
	localStorage.setItem(AUTH_FLAG_KEY, "true");
	emitAuthChange();

	return { ok: true, message: "Login successful." };
};

export const logoutUser = () => {
	localStorage.removeItem(SESSION_KEY);
	localStorage.removeItem(AUTH_FLAG_KEY);
	emitAuthChange();
};
