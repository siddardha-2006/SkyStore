import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { addToast } from '../store/slices/toastSlice';

export function useToast() {
  const dispatch = useDispatch();

  const notify = useCallback(
    (message, type = 'info') => {
      dispatch(addToast({ message, type }));
    },
    [dispatch]
  );

  return {
    success: (msg) => notify(msg, 'success'),
    error: (msg) => notify(msg, 'error'),
    info: (msg) => notify(msg, 'info'),
  };
}
