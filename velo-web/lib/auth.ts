import NextAuth, { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Client-side sign in function
export async function signInWithCredentials(email: string, password: string) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  if (!res.ok || !data.success) {
    throw new Error(data.error || data.message || 'Login failed');
  }

  return data.data;
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const res = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password,
            }),
          });

          const data = await res.json();
          console.log('[NextAuth] Login response status:', res.status);
          console.log('[NextAuth] Login response body:', JSON.stringify(data));

          if (!res.ok) {
            console.error('[NextAuth] Login failed:', data);
            return null;
          }

          // Handle .NET Core response: { accessToken, refreshToken, user: { id, email, fullName } }
          // Also handle legacy Express format: { success, data: { accessToken, user } }
          const payload = data.data ?? data; // unwrap if wrapped in { data: ... }
          const user = payload.user ?? payload.User;
          const accessToken = payload.accessToken ?? payload.AccessToken ?? payload.token ?? payload.Token;
          const refreshToken = payload.refreshToken ?? payload.RefreshToken;

          if (!accessToken) {
            console.error('[NextAuth] Missing accessToken in response');
            return null;
          }

          let decodedUser = user;
          if (!decodedUser && accessToken) {
             try {
                // Decode JWT Payload safely
                const base64Url = accessToken.split('.')[1];
                const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                }).join(''));
                const decoded = JSON.parse(jsonPayload);
                decodedUser = {
                   id: decoded.sub || decoded.nameid || credentials.email,
                   email: decoded.email || credentials.email,
                   name: decoded.name || decoded.unique_name || credentials.email
                };
             } catch(e) {
                console.warn('[NextAuth] Could not decode JWT, using fallback user info');
                decodedUser = { id: credentials.email, email: credentials.email, name: credentials.email };
             }
          }

          return {
            id: String(decodedUser.id ?? decodedUser.Id ?? credentials.email),
            email: decodedUser.email ?? decodedUser.Email ?? credentials.email,
            name: decodedUser.name ?? decodedUser.Name ?? decodedUser.fullName ?? decodedUser.FullName ?? credentials.email,
            accessToken,
            refreshToken: refreshToken ?? '',
          };
        } catch (error) {
          console.error('[NextAuth] Auth authorize error:', error);
          return null;
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  jwt: {
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      // Chỉ xử lý OAuth (google, github, etc), không xử lý credentials
      if (account?.provider !== 'credentials' && user.email) {
        try {
          // Gọi backend để tạo/cập nhật user
          const res = await fetch(`${API_URL}/api/auth/oauth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: user.email,
              name: user.name,
              avatar: user.image,
              provider: account?.provider,
              providerId: account?.providerAccountId,
            }),
          });

          const data = await res.json();

          if (!res.ok || !data.success) {
            console.error('OAuth sync failed:', data.error);
            return false;
          }

          // Lưu tokens vào user object để dùng trong jwt callback
          (user as any).accessToken = data.data.accessToken;
          (user as any).refreshToken = data.data.refreshToken;
          (user as any).id = data.data.user.id;

          return true;
        } catch (error) {
          console.error('OAuth signIn error:', error);
          return false;
        }
      }
      return true;
    },

    async jwt({ token, user, account, profile }) {
      // Khi signIn thành công, user object có chứa tokens từ OAuth
      if (user) {
        token.accessToken = (user as any).accessToken;
        token.refreshToken = (user as any).refreshToken;
        token.id = (user as any).id || user.id;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).accessToken = token.accessToken;
        (session.user as any).refreshToken = token.refreshToken;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};
