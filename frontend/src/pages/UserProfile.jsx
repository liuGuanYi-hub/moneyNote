import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useAppStore } from '../stores/appStore';
import { useCategoryStore } from '../stores/categoryStore';
import { toast } from '../stores/toastStore';

const UserProfile = () => {
  const user = useAuthStore(s => s.user);
  const isDemo = useAuthStore(s => s.isDemo);
  const logout = useAuthStore(s => s.logout);
  const darkMode = useAppStore(s => s.darkMode);
  const toggleDarkMode = useAppStore(s => s.toggleDarkMode);
  const clearApp = useAppStore(s => s.clear);
  const clearCategories = useCategoryStore(s => s.clear);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    clearCategories();
    clearApp();
    navigate('/login', { replace: true });
  };

  const handleToggleDark = () => {
    toggleDarkMode();
    document.body.classList.toggle('dark-mode');
  };

  const handleExportHint = () => {
    toast.info(isDemo ? '演示模式下可在正式后端启用 CSV 账单导出' : '已准备导出当前账本数据');
  };

  return (
    <div id="page-user" className="page">
      <div className="pb-header">
        <div>
          <div className="pb-title">我的账本</div>
          <div className="pb-sub">{isDemo ? '本地演示预览账号' : '云端同步已连接'}</div>
        </div>
        <button type="button" className="pb-icon-btn" onClick={handleToggleDark} aria-label="切换深色模式">
          <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'}`}></i>
        </button>
      </div>

      {/* Pastel User Profile Hero Card */}
      <div className="pb-lilac-card" style={{ gap: 14 }}>
        <div className="pb-spread">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 18, background: 'var(--pb-ink)',
              color: 'var(--pb-bg)', display: 'grid', placeItems: 'center', fontSize: 20, fontWeight: 750
            }}>
              {(user?.nickname || user?.username || '林').slice(0, 1)}
            </div>
            <div>
              <b style={{ fontSize: 18, display: 'block' }}>{user?.nickname || user?.username || '林溪'}</b>
              <span style={{ fontSize: 12, color: 'var(--pb-ink-2)' }}>@{user?.username || 'linxi'}</span>
            </div>
          </div>
          <span className="pb-tag">Soft Wallet</span>
        </div>
        <div className="pb-spread" style={{ fontSize: 12.5, color: 'var(--pb-ink-2)' }}>
          <span>当前主题：{darkMode ? '夜间模式' : '马卡龙浅色'}</span>
          <span>坚持记账中</span>
        </div>
      </div>

      <div className="menu-list">
        <div className="menu-item" onClick={handleToggleDark}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="cat-icon is-butter" style={{ width: 34, height: 34, borderRadius: 12, fontSize: 14 }}>
              <i className={darkMode ? 'fas fa-moon' : 'fas fa-sun'}></i>
            </span>
            <span>{darkMode ? '切换白天模式' : '切换夜间模式'}</span>
          </span>
          <i className={`fas ${darkMode ? 'fa-toggle-on' : 'fa-toggle-off'}`} style={{ color: darkMode ? 'var(--pb-emerald)' : 'var(--pb-muted)', fontSize: 22 }}></i>
        </div>

        <div className="menu-item" onClick={() => navigate('/budgets')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="cat-icon is-mint" style={{ width: 34, height: 34, borderRadius: 12, fontSize: 14 }}>
              <i className="fas fa-sliders"></i>
            </span>
            <span>预算管理</span>
          </span>
          <i className="fas fa-chevron-right" style={{ color: 'var(--pb-muted)', fontSize: 12 }}></i>
        </div>

        <div className="menu-item" onClick={handleExportHint}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="cat-icon is-lilac" style={{ width: 34, height: 34, borderRadius: 12, fontSize: 14 }}>
              <i className="fas fa-file-export"></i>
            </span>
            <span>账单导出</span>
          </span>
          <i className="fas fa-chevron-right" style={{ color: 'var(--pb-muted)', fontSize: 12 }}></i>
        </div>

        <div className="menu-item" onClick={() => navigate('/recycle-bin')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="cat-icon" style={{ width: 34, height: 34, borderRadius: 12, fontSize: 14, background: 'var(--pb-blush)' }}>
              <i className="fas fa-trash-alt"></i>
            </span>
            <span>回收站</span>
          </span>
          <i className="fas fa-chevron-right" style={{ color: 'var(--pb-muted)', fontSize: 12 }}></i>
        </div>
      </div>

      <button
        type="button"
        className="btn-block is-outline"
        style={{ marginTop: 8, borderColor: 'var(--pb-danger)', color: 'var(--pb-danger)' }}
        onClick={handleLogout}
      >
        退出登录
      </button>
    </div>
  );
};

export default UserProfile;
