import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import ToastContainer from '../components/ToastContainer';

const MainLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const showNavBar = ['/', '/statistics', '/discover', '/user'].includes(location.pathname);

  return (
    <div id="app">
      <Outlet />

      {showNavBar && (
        <nav className="notch-dock" id="nav-bar" aria-label="主导航">
          <button
            type="button"
            className={`dock-item ${location.pathname === '/' ? 'active' : ''}`}
            onClick={() => navigate('/')}
          >
            <i className="fas fa-receipt" style={{ fontSize: 16 }}></i>
            <span>明细</span>
          </button>

          <button
            type="button"
            className={`dock-item ${location.pathname === '/statistics' ? 'active' : ''}`}
            onClick={() => navigate('/statistics')}
          >
            <i className="fas fa-chart-pie" style={{ fontSize: 16 }}></i>
            <span>统计</span>
          </button>

          <div
            className="dock-center-wrap"
            role="button"
            tabIndex={0}
            aria-label="记一笔"
            onClick={() => navigate('/record')}
            onKeyDown={(e) => e.key === 'Enter' && navigate('/record')}
          >
            <div className="notch-home">
              <i className="fas fa-plus"></i>
            </div>
          </div>

          <button
            type="button"
            className={`dock-item ${location.pathname === '/discover' ? 'active' : ''}`}
            onClick={() => navigate('/discover')}
          >
            <i className="fas fa-compass" style={{ fontSize: 16 }}></i>
            <span>发现</span>
          </button>

          <button
            type="button"
            className={`dock-item ${location.pathname === '/user' ? 'active' : ''}`}
            onClick={() => navigate('/user')}
          >
            <i className="fas fa-user" style={{ fontSize: 16 }}></i>
            <span>我的</span>
          </button>
        </nav>
      )}
      <ToastContainer />
    </div>
  );
};

export default MainLayout;
