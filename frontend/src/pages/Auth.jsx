import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { useCategoryStore } from '../stores/categoryStore';
import { toast } from '../stores/toastStore';

const Login = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const login = useAuthStore(s => s.login);
    const enterDemoMode = useAuthStore(s => s.enterDemoMode);
    const loadCategories = useCategoryStore(s => s.loadCategories);
    const navigate = useNavigate();

    const handleLogin = async () => {
        if (!username || !password) return toast.error('请输入账号和密码');
        setLoading(true);
        try {
            const data = await apiFetch('/users/login', { method: 'POST', body: { username, password } });
            login(data.user, data.token);
            onLogin(data.user);
        } catch (e) {
            toast.error(e.message || '登录失败');
        } finally {
            setLoading(false);
        }
    };

    const handleDemoEnter = async () => {
        enterDemoMode();
        await loadCategories().catch(() => {});
        toast.success('已进入本地演示预览模式');
        navigate('/', { replace: true });
    };

    return (
        <div id="page-login" className="page" style={{ padding: '32px 22px 28px', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="pb-spread">
                    <div style={{
                        width: 44, height: 44, borderRadius: 14, background: 'var(--pb-ink)',
                        color: 'var(--pb-bg)', display: 'grid', placeItems: 'center', fontSize: 18
                    }}>
                        <i className="fas fa-wallet"></i>
                    </div>
                    <span className="pb-tag" style={{ background: 'var(--pb-mint)' }}>Soft Wallet · Pastel</span>
                </div>

                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 750, letterSpacing: '-0.03em', color: 'var(--pb-ink)', lineHeight: 1.2 }}>
                        记账助手
                    </h1>
                    <p style={{ marginTop: 6, fontSize: 13.5, color: 'var(--pb-muted)' }}>
                        轻巧的个人预算与日常记账本，清晰掌控每一笔收支。
                    </p>
                </div>

                <div className="pb-mint-card" style={{ gap: 10 }}>
                    <div className="pb-spread">
                        <b style={{ fontSize: 14, color: 'var(--pb-ink)' }}>马卡龙多屏记账体验</b>
                        <span className="pb-tag">4 核心流</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className="pb-tag">预算总览</span>
                        <span className="pb-tag">分类限额</span>
                        <span className="pb-tag">AI 语音速记</span>
                        <span className="pb-tag">趋势洞察</span>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
                    <div>
                        <label className="form-label">账号</label>
                        <input
                            type="text"
                            className="pb-input"
                            placeholder="请输入用户名"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="form-label">密码</label>
                        <input
                            type="password"
                            className="pb-input"
                            placeholder="请输入密码"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                        />
                    </div>
                </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 18 }}>
                <button type="button" className="btn-block" onClick={handleLogin} disabled={loading}>
                    {loading ? '登 录 中...' : '登 录'}
                </button>
                <button type="button" className="btn-block is-outline" onClick={handleDemoEnter}>
                    <i className="fas fa-sparkles"></i> 本地演示预览（免后端）
                </button>
                <div style={{ textAlign: 'center', marginTop: 4 }}>
                    <Link to="/register" style={{ fontSize: 13, color: 'var(--pb-ink-2)', fontWeight: 600, textDecoration: 'none' }}>
                        没有账号？点击注册
                    </Link>
                </div>
            </div>
        </div>
    );
};

const Register = ({ onRegisterSuccess }) => {
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: '',
        confirm: '',
        nickname: ''
    });
    const [loading, setLoading] = useState(false);
    const login = useAuthStore(s => s.login);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRegister = async () => {
        const { email, username, password, confirm, nickname } = formData;
        if (!email || !username || !password) return toast.error('请填写相关信息');
        if (password !== confirm) return toast.error('两次密码不一致');

        setLoading(true);
        try {
            const data = await apiFetch('/users/register', {
                method: 'POST',
                body: { email, username, password, nickname: nickname || username }
            });
            login(data.user, data.token);
            toast.success('注册成功，已自动登录');
            onRegisterSuccess(data.user);
        } catch (e) {
            toast.error(e.message || '注册失败');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div id="page-register" className="page-fullscreen">
            <div className="common-header">
                <span className="back-btn" onClick={() => navigate('/login')}>
                    <i className="fas fa-chevron-left"></i>
                </span>
                <div className="header-title">创建账号</div>
                <div style={{ width: 34 }}></div>
            </div>
            <div className="page" style={{ paddingBottom: 28 }}>
                <div className="pb-lilac-card" style={{ gap: 4 }}>
                    <b style={{ fontSize: 16 }}>开始记录每一笔消费</b>
                    <span style={{ fontSize: 12.5, color: 'var(--pb-ink-2)' }}>注册后即可同步云端账本与多月预算。</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                        <label className="form-label">手机号 / 邮箱</label>
                        <input type="text" name="email" className="pb-input" placeholder="请输入手机号或邮箱" value={formData.email} onChange={handleChange} />
                    </div>
                    <div>
                        <label className="form-label">用户名</label>
                        <input type="text" name="username" className="pb-input" placeholder="设置登录用户名" value={formData.username} onChange={handleChange} />
                    </div>
                    <div>
                        <label className="form-label">昵称（可选）</label>
                        <input type="text" name="nickname" className="pb-input" placeholder="例如：林溪" value={formData.nickname} onChange={handleChange} />
                    </div>
                    <div>
                        <label className="form-label">密码</label>
                        <input type="password" name="password" className="pb-input" placeholder="设置密码" value={formData.password} onChange={handleChange} />
                    </div>
                    <div>
                        <label className="form-label">确认密码</label>
                        <input type="password" name="confirm" className="pb-input" placeholder="再次输入密码" value={formData.confirm} onChange={handleChange} />
                    </div>
                </div>

                <button type="button" className="btn-block" style={{ marginTop: 8 }} onClick={handleRegister} disabled={loading}>
                    {loading ? '注 册 中...' : '立即注册'}
                </button>
            </div>
        </div>
    );
};

export { Login, Register };
