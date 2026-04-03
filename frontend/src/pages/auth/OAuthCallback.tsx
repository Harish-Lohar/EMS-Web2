import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services';
import toast from 'react-hot-toast';

export default function OAuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');

    if (!accessToken || !refreshToken) {
      toast.error('OAuth login failed');
      navigate('/login');
      return;
    }

    (async () => {
      try {
        // Store tokens temporarily to make the profile request
        useAuthStore.setState({ accessToken, refreshToken });
        const res = await authService.getProfile();
        const user = res.data.data;
        setAuth(user, accessToken, refreshToken);
        toast.success(`Welcome, ${user.firstName}!`);
        navigate('/', { replace: true });
      } catch {
        navigate('/login');
      }
    })();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <Loader2 size={40} className="animate-spin text-primary-600 mx-auto mb-4" />
        <p className="text-gray-600">Completing sign-in...</p>
      </div>
    </div>
  );
}
