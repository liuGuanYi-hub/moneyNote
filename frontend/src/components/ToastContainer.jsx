import { useToastStore } from '../stores/toastStore';

const ToastContainer = () => {
  const toasts = useToastStore(s => s.toasts);
  const removeToast = useToastStore(s => s.removeToast);

  if (toasts.length === 0) return null;

  const badgeIcon = {
    success: 'fa-check',
    error: 'fa-circle-exclamation',
    info: 'fa-sparkles',
  };

  const badgeColor = {
    success: '#6ee7b7',
    error: '#fda4af',
    info: '#ddd6fe',
  };

  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 10000,
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      maxWidth: '90%',
    }}>
      {toasts.map(t => (
        <div
          key={t.id}
          onClick={() => removeToast(t.id)}
          style={{
            background: '#121417',
            color: '#ffffff',
            padding: '10px 16px',
            borderRadius: '999px',
            boxShadow: '0 14px 28px -10px rgba(18, 20, 23, 0.38)',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            animation: 'toastIn 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <i className={`fas ${badgeIcon[t.type] || 'fa-circle-info'}`} style={{ color: badgeColor[t.type] || '#fff' }}></i>
          <span>{t.message}</span>
        </div>
      ))}
      <style>{`
        @keyframes toastIn {
          from { opacity: 0; transform: translateY(-14px) scale(0.94); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
};

export default ToastContainer;
