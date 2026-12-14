import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, getApiStatusCode } from '../services/api';

export function useStudentErrorHandler() {
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);

  const handleStudentError = useCallback(
    (err: unknown, options?: { silentToast?: boolean }): number | null => {
      const status = getApiStatusCode(err);
      const parsed = extractApiError(err);

      if (status === 401) {
        setUser(null);
        showToast('Please sign in with your verified student account to continue.', 'info');
        navigate('/login', { state: { from: location }, replace: true });
        return 401;
      }

      if (status === 403) {
        setForbiddenMessage(
          parsed.message || 'Your account is not eligible for student portal access.',
        );
        return 403;
      }

      if (!options?.silentToast) {
        showToast(parsed.message, 'error');
      }
      return status;
    },
    [location, navigate, setUser, showToast],
  );

  return {
    forbiddenMessage,
    clearForbidden: () => setForbiddenMessage(null),
    handleStudentError,
  };
}
