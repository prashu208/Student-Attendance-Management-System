import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ message = 'Loading...', fullScreen = false }) => {
  const wrapperClass = fullScreen
    ? 'min-h-screen flex flex-col items-center justify-center bg-slate-50'
    : 'py-16 flex flex-col items-center justify-center';

  return (
    <div className={wrapperClass}>
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mb-3" />
      <p className="text-sm font-medium text-slate-500">{message}</p>
    </div>
  );
};

export default LoadingSpinner;
