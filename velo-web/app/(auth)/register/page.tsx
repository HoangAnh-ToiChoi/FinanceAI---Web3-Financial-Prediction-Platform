'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { ROUTES } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [age, setAge] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    
    if (!name.trim()) return setError('Vui lòng nhập họ tên.');
    if (!age || isNaN(Number(age)) || Number(age) < 18 || Number(age) > 120) {
      return setError('Độ tuổi phải từ 18 đến 120.');
    }
    if (password !== confirmPassword) {
      return setError('Mật khẩu xác nhận không khớp.');
    }
    if (password.length < 6) {
      return setError('Mật khẩu cần ít nhất 6 ký tự.');
    }

    setLoading(true);
    try {
      // 1 & 2. Gọi API đăng ký trực tiếp và truyền payload chuẩn .NET
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5158';
      const res = await fetch(`${apiUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          FullName: name,
          Email: email,
          Password: password,
          Age: Number(age)
        })
      });

      // 3. Xử lý kịch bản lỗi từ Backend
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        
        let errorMessage = data.Message || data.message || data.error || data.title || 'Đăng ký thất bại. Vui lòng thử lại sau.';
        
        // Nếu backend ném lỗi validation (.NET ProblemDetails)
        if (data.errors && typeof data.errors === 'object') {
            const firstErrorKey = Object.keys(data.errors)[0];
            const firstErrorMsg = data.errors[firstErrorKey][0];
            errorMessage = firstErrorMsg;
        }

        setError(errorMessage);
        setLoading(false);
        return;
      }

      // 4. Nếu đăng ký thành công, tự động gọi signIn NextAuth
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false
      });
      
      if (result?.error) {
        setError('Đăng ký thành công nhưng tự động đăng nhập thất bại: ' + result.error);
        setLoading(false);
        return;
      }
      
      router.push(ROUTES.dashboard);
      router.refresh();
    } catch (err: unknown) {
      console.error('[Register Error]', err);
      setError('Đã xảy ra lỗi kết nối. Vui lòng kiểm tra lại mạng và thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Tạo tài khoản</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Nhập thông tin để đăng ký Velo.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="name">Họ tên</Label>
          <Input
            id="name"
            type="text"
            placeholder="Nhập họ tên"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            className="bg-background border-border"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="age">Độ tuổi</Label>
          <Input
            id="age"
            type="number"
            placeholder="Nhập tuổi (18-120)"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            min={18}
            max={120}
            required
            className="bg-background border-border"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="Nhập email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            className="bg-background border-border"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Mật khẩu</Label>
          <Input
            id="password"
            type="password"
            placeholder="Ít nhất 6 ký tự"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            className="bg-background border-border"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Nhập lại mật khẩu"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
            className="bg-background border-border"
          />
        </div>
        <Button
          type="submit"
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          disabled={loading}
        >
          {loading ? 'Đang xử lý...' : 'Đăng ký'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Đã có tài khoản?{' '}
        <Link
          href={ROUTES.login}
          className="font-medium text-primary hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
