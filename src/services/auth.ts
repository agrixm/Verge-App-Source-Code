import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiHelper } from './api';

export type Session = {
  _id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  profilePic?: string;
  [key: string]: any;
};

const BACKEND_USER_KEY = 'backend_user';
const BACKEND_SYNCED_KEY = 'backend_synced';
const GUEST_MODE_KEY = 'guest_mode';

const parseResponseBody = async (response: Response): Promise<any> => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return await response.json().catch(() => null);
  }
  return await response.text().catch(() => '');
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const toSession = (payload: any, fallbackEmail: string): Session | null => {
  if (!payload || typeof payload !== 'object') return null;

  const source =
    (payload.data && typeof payload.data === 'object' && payload.data) ||
    (payload.user && typeof payload.user === 'object' && payload.user) ||
    payload;

  const email = String(source?.email || fallbackEmail || '').trim();
  if (!email) return null;

  return {
    ...source,
    _id: String(source?._id || ''),
    email,
    name: String(source?.name || ''),
    emailVerified: Boolean(source?.emailVerified ?? true),
  };
};

export const authService = {
  /**
   * Returns the persistent MongoDB profile (which has _id).
   */
  getUserSession: async (): Promise<Session | null> => {
    return await authService.getBackendUser();
  },

  signOut: async (): Promise<void> => {
    try {
      await AsyncStorage.multiRemove([
        BACKEND_USER_KEY,
        BACKEND_SYNCED_KEY,
        GUEST_MODE_KEY,
      ]);
    } catch {
      // Ignore errors on logout
    }
  },

  getBackendUser: async (): Promise<Session | null> => {
    const raw = await AsyncStorage.getItem(BACKEND_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  setBackendUser: async (user: Session): Promise<void> => {
    await authService.clearGuestMode();
    await AsyncStorage.setItem(BACKEND_USER_KEY, JSON.stringify(user));
  },

  setGuestMode: async (): Promise<void> => {
    await AsyncStorage.setItem(GUEST_MODE_KEY, 'true');
  },

  clearGuestMode: async (): Promise<void> => {
    await AsyncStorage.removeItem(GUEST_MODE_KEY);
  },

  isGuestMode: async (): Promise<boolean> => {
    const raw = await AsyncStorage.getItem(GUEST_MODE_KEY);
    return raw === 'true';
  },

  checkEmailVerified: async (email: string): Promise<boolean> => {
    try {
      const response = await apiHelper.fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/api/users/get?email=${encodeURIComponent(email)}`,
        { method: 'POST' }
      );
      const data = await response.json();
      return data.data?.emailVerified || false;
    } catch {
      return false;
    }
  },

  loginWithPassword: async (email: string, password: string): Promise<Session> => {
    const response = await apiHelper.fetch(
      `${process.env.EXPO_PUBLIC_API_URL}/api/users/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Login failed');
    }

    await authService.setBackendUser(data.data);
    return data.data;
  },

  register: async (name: string, email: string, password: string): Promise<Session> => {
    const response = await apiHelper.fetch(
      `${process.env.EXPO_PUBLIC_API_URL}/api/users/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Registration failed');
    }

    // User is created but not verified yet. 
    // We can't setBackendUser yet because they need to verify OTP first to login.
    return data.data;
  },

  sendLoginOtp: async (email: string): Promise<void> => {
    const response = await apiHelper.fetch(
      `${process.env.EXPO_PUBLIC_API_URL}/api/users/login-otp`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Failed to send OTP');
    }
  },

  sendVerificationCode: async (email: string): Promise<void> => {
    const response = await apiHelper.fetch(
      `${process.env.EXPO_PUBLIC_API_URL}/api/email`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      }
    );

    let data;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    }

    if (!response.ok) {
      throw new Error(data?.message || `Error ${response.status}: Connection failed`);
    }
  },

  confirmVerificationCode: async (email: string, code: string): Promise<Session> => {
    const normalizedEmail = email.trim();

    const response = await apiHelper.fetch(
      `${process.env.EXPO_PUBLIC_API_URL}/api/email/confirm`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, code }),
      }
    );

    const data = await parseResponseBody(response);
    if (!response.ok) {
      const message = typeof data === 'object' && data ? data.message : null;
      throw new Error(message || 'Verification failed');
    }

    // Some backends may return the user directly on verification.
    const sessionFromConfirm = toSession(data, normalizedEmail);
    if (sessionFromConfirm && sessionFromConfirm._id) {
      await authService.setBackendUser({ ...sessionFromConfirm, emailVerified: true });
      return { ...sessionFromConfirm, emailVerified: true };
    }

    // Retry profile fetch for eventual-consistency delays after verification.
    const encodedEmail = encodeURIComponent(normalizedEmail);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const userRes = await apiHelper.fetch(
          `${process.env.EXPO_PUBLIC_API_URL}/api/users/get?email=${encodedEmail}`,
          { method: 'POST' }
        );
        const userData = await parseResponseBody(userRes);
        const sessionFromProfile = toSession(userData, normalizedEmail);

        if (userRes.ok && sessionFromProfile) {
          const verifiedSession = { ...sessionFromProfile, emailVerified: true };
          await authService.setBackendUser(verifiedSession);
          return verifiedSession;
        }
      } catch {
        // Retry below
      }

      if (attempt < 2) {
        await sleep(300 * (attempt + 1));
      }
    }

    // Verification already succeeded; allow login with minimal session and let profile hydrate later.
    const fallbackSession: Session = sessionFromConfirm || {
      _id: '',
      email: normalizedEmail,
      name: '',
      emailVerified: true,
    };
    fallbackSession.emailVerified = true;
    await authService.setBackendUser(fallbackSession);
    return fallbackSession;
  },

  deleteUserData: async (userId: string): Promise<void> => {
    const payload = JSON.stringify({ userId });
    const attempts: { url: string; method: 'POST' | 'DELETE' }[] = [
      // Current backend route in this repo: router.post("/delete") mounted at /api/users
      { url: `${process.env.EXPO_PUBLIC_API_URL}/api/users/delete`, method: 'POST' },
      // Backward-compatible fallbacks
      { url: `${process.env.EXPO_PUBLIC_API_URL}/api/delete`, method: 'DELETE' },
      { url: `${process.env.EXPO_PUBLIC_API_URL}/api/delete`, method: 'POST' },
    ];

    let lastMessage = 'Failed to delete user data';

    for (const attempt of attempts) {
      const response = await apiHelper.fetch(attempt.url, {
        method: attempt.method,
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });

      const data = await parseResponseBody(response);
      if (response.ok) return;

      const message = typeof data === 'object' && data ? data.message : null;
      if (message) lastMessage = message;

      // Most likely route mismatch if method not allowed / not found; try next method.
      if (response.status === 404 || response.status === 405) {
        lastMessage = 'Delete endpoint not found on server. Please add user delete route in backend.';
        continue;
      }

      throw new Error(lastMessage);
    }

    throw new Error(lastMessage);
  },
};
