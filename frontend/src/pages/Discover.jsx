import { useState } from 'react';
import confetti from 'canvas-confetti';
import { apiFetch } from '../services/api';
import { useCategoryStore } from '../stores/categoryStore';
import { useAppStore } from '../stores/appStore';
import { toast } from '../stores/toastStore';

const Discover = () => {
  const expenseCategories = useCategoryStore(s => s.expense);
  const incomeCategories = useCategoryStore(s => s.income);
  const currentDate = useAppStore(s => s.currentDate);
  const [showAchievements, setShowAchievements] = useState(false);
  const [medalsData, setMedalsData] = useState({ unlockedCount: 0, medals: [] });
  const [loadingAchievements, setLoadingAchievements] = useState(false);

  // Inline budget diagnosis modal state
  const [diagOpen, setDiagOpen] = useState(false);
  const [budgetTarget, setBudgetTarget] = useState(() => localStorage.getItem('moneyNote_budget') || '3000');
  const [diagStats, setDiagStats] = useState(null);

  const tips = ['记账要持之以恒！', '给大额消费设一条预算警戒线。', '每周复盘一次统计占比，减少隐形扣款。', '顺手备注用途，月底回看更有感。'];
  const showRandomTip = () => toast.info(tips[Math.floor(Math.random() * tips.length)]);

  const openBudgetDiagnosis = async () => {
    setDiagOpen(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      const overview = await apiFetch(`/statistics/monthly-overview?year=${year}&month=${month}`, { auth: true });
      setDiagStats(overview || { totalExpense: 0, totalIncome: 0, balance: 0 });
    } catch (e) {
      toast.error('获取数据失败: ' + e.message);
    }
  };

  const saveBudgetTarget = () => {
    const num = parseFloat(budgetTarget);
    if (isNaN(num) || num <= 0) return toast.error('请输入有效的预算金额');
    localStorage.setItem('moneyNote_budget', String(num));
    toast.success('月度参考预算已保存');
  };

  const loadAchievements = async () => {
    setLoadingAchievements(true);
    setShowAchievements(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      const [allRecords, stats] = await Promise.all([
        apiFetch('/records', { auth: true }),
        apiFetch(`/statistics/monthly-overview?year=${year}&month=${month}`, { auth: true })
      ]);

      const categoryMap = {};
      [...expenseCategories, ...incomeCategories].forEach(cat => { categoryMap[cat.id] = cat; });

      let unlockedCount = 0;
      const medals = [];

      const count = (allRecords || []).length;
      medals.push({ id: 'first', name: '初来乍到', desc: '记下第一笔账', current: count, target: 1, icon: 'fa-seedling' });

      const dates = [...new Set((allRecords || []).map(r => r.recordDate))].sort();
      let maxStreak = 0;
      let currentStr = 0;
      dates.forEach((d, i) => {
        if (i > 0 && (new Date(d) - new Date(dates[i - 1])) / 86400000 === 1) currentStr++;
        else currentStr = 1;
        maxStreak = Math.max(maxStreak, currentStr);
      });
      medals.push({ id: 'streak', name: '持之以恒', desc: '连续记账 7 天', current: maxStreak, target: 7, icon: 'fa-fire' });
      medals.push({ id: 'pro', name: '理财达人', desc: '连续记账 30 天', current: maxStreak, target: 30, icon: 'fa-gem' });

      let maxExp = 0;
      (allRecords || []).forEach(r => { if (r.type === 'expense') maxExp = Math.max(maxExp, parseFloat(r.amount)); });
      medals.push({ id: 'rich', name: '大额守护', desc: '单笔支出 > 1000', current: Math.floor(maxExp), target: 1000, icon: 'fa-coins' });

      const early = (allRecords || []).some(r => new Date(r.createdAt).getHours() < 6) ? 1 : 0;
      medals.push({ id: 'early', name: '早起鸟', desc: '早晨 6 点前记账', current: early, target: 1, icon: 'fa-dove' });

      const night = (allRecords || []).some(r => {
        const h = new Date(r.createdAt).getHours();
        const cat = categoryMap[r.categoryId]?.name || '';
        return h >= 22 && cat.match(/[餐饮食]/);
      }) ? 1 : 0;
      medals.push({ id: 'night', name: '深夜食堂', desc: '22点后记餐饮', current: night, target: 1, icon: 'fa-moon' });

      const income = parseFloat(stats?.totalIncome || 0);
      const balance = parseFloat(stats?.balance || 0);
      const rate = income > 0 ? balance / income : 0;
      medals.push({ id: 'master', name: '精打细算', desc: '结余率 > 30%', current: rate, target: 0.3, isPercentage: true, icon: 'fa-crown' });

      medals.forEach(m => { if (m.current >= m.target) unlockedCount++; });
      setMedalsData({ unlockedCount, medals });

      if (unlockedCount > 0) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: ['#14a68e', '#f59e0b', '#c4b5fd'] });
      }
    } catch (e) {
      console.error('Failed to load achievements', e);
    } finally {
      setLoadingAchievements(false);
    }
  };

  if (showAchievements) {
    return (
      <div id="page-medals" className="page-fullscreen">
        <div className="common-header">
          <span className="back-btn" onClick={() => setShowAchievements(false)}>
            <i className="fas fa-chevron-left"></i>
          </span>
          <div className="header-title">成就勋章</div>
          <div style={{ width: 34 }}></div>
        </div>
        <div className="page" style={{ paddingBottom: 32 }}>
          <div className="pb-lilac-card">
            <div className="pb-spread">
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--pb-ink-2)' }}>已点亮勋章</span>
              <span className="pb-tag">记账里程碑</span>
            </div>
            <div className="t-num" style={{ fontSize: 32, fontWeight: 750 }}>
              {medalsData.unlockedCount}
              <span style={{ opacity: 0.45, fontSize: 20 }}> / {medalsData.medals.length}</span>
            </div>
          </div>

          {loadingAchievements ? (
            <div className="pb-surface-card" style={{ textAlign: 'center', color: 'var(--pb-muted)' }}>加载勋章中...</div>
          ) : (
            <div id="medal-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {medalsData.medals.map(m => {
                const unlocked = m.current >= m.target;
                const ratio = Math.min(m.current / m.target, 1);
                return (
                  <div key={m.id} className={`medal-card ${unlocked ? 'unlocked' : ''}`}>
                    <div className="medal-icon-wrapper"><i className={`fas ${m.icon}`}></i></div>
                    <div className="medal-name">{m.name}</div>
                    <div className="medal-desc">{m.desc}</div>
                    {!unlocked && (
                      <>
                        <div className="medal-progress-bg">
                          <div className="medal-progress-bar" style={{ width: `${ratio * 100}%` }}></div>
                        </div>
                        <div className="medal-progress-text t-num">
                          {m.isPercentage ? `${(m.current * 100).toFixed(0)}%/${(m.target * 100).toFixed(0)}%` : `${m.current}/${m.target}`}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const parsedTarget = Math.max(1, parseFloat(budgetTarget || '3000') || 3000);
  const spent = parseFloat(diagStats?.totalExpense || 0);
  const remain = parsedTarget - spent;
  const diagPct = Math.min(100, (spent / parsedTarget) * 100);
  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, lastDay - today.getDate() + 1);
  const dailyAllowance = remain > 0 ? (remain / daysLeft).toFixed(1) : '0.0';

  return (
    <div id="page-discover" className="page">
      <div className="pb-header">
        <div>
          <div className="pb-title">发现</div>
          <div className="pb-sub">习惯养成与智能财务小工具</div>
        </div>
        <span className="pb-tag" style={{ background: 'var(--pb-butter)' }}>Pastel Lab</span>
      </div>

      <div className="pb-mint-card" style={{ cursor: 'pointer' }} onClick={openBudgetDiagnosis}>
        <div className="pb-spread">
          <span className="pb-tag">智能诊断</span>
          <i className="fas fa-arrow-up-right-from-square" style={{ fontSize: 12, opacity: 0.6 }}></i>
        </div>
        <b style={{ fontSize: 18 }}>本月预算健康度测算</b>
        <span style={{ fontSize: 12.5, color: 'var(--pb-ink-2)' }}>
          根据当前支出节奏，计算剩余每天可自由支配额度。
        </span>
      </div>

      <div className="pb-lilac-card" style={{ cursor: 'pointer' }} onClick={loadAchievements}>
        <div className="pb-spread">
          <span className="pb-tag">里程碑</span>
          <i className="fas fa-trophy"></i>
        </div>
        <b style={{ fontSize: 18 }}>成就勋章馆</b>
        <span style={{ fontSize: 12.5, color: 'var(--pb-ink-2)' }}>
          解锁连续记账、早起鸟、精打细算等 7 枚趣味徽章。
        </span>
      </div>

      <div className="pb-butter-card" style={{ cursor: 'pointer' }} onClick={showRandomTip}>
        <div className="pb-spread">
          <span className="pb-tag">每日灵感</span>
          <i className="fas fa-lightbulb"></i>
        </div>
        <b style={{ fontSize: 17 }}>随机一条记账小贴士</b>
        <span style={{ fontSize: 12.5, color: 'var(--pb-ink-2)' }}>
          点击抽取今天的小提示，保持记录习惯。
        </span>
      </div>

      {/* Budget Diagnosis Sheet */}
      {diagOpen && (
        <div className="pb-sheet-backdrop" onClick={() => setDiagOpen(false)}>
          <div className="pb-sheet" onClick={e => e.stopPropagation()}>
            <div className="pb-spread">
              <b style={{ fontSize: 17 }}>预算健康诊断</b>
              <button type="button" className="pb-icon-btn" onClick={() => setDiagOpen(false)}>
                <i className="fas fa-xmark"></i>
              </button>
            </div>

            <div className="pb-mint-card">
              <div className="pb-spread">
                <span style={{ fontSize: 13, fontWeight: 600 }}>参考月预算</span>
                <b className="t-num">{diagPct.toFixed(0)}% 已使用</b>
              </div>
              <div className="pb-progress-track">
                <div className={`pb-progress-fill ${remain < 0 ? 'is-over' : ''}`} style={{ width: `${diagPct}%` }}></div>
              </div>
              <div className="pb-spread" style={{ fontSize: 12.5, color: 'var(--pb-ink-2)' }}>
                <span className="t-num">已支 ¥{spent.toFixed(0)}</span>
                <span className="t-num" style={{ fontWeight: 700 }}>
                  {remain >= 0 ? `剩余 ¥${remain.toFixed(0)} · 日均可用 ¥${dailyAllowance}` : `已超支 ¥${Math.abs(remain).toFixed(0)}`}
                </span>
              </div>
            </div>

            <div>
              <label className="form-label">调整月度参考预算 (¥)</label>
              <input
                type="number"
                className="pb-input t-num"
                value={budgetTarget}
                onChange={e => setBudgetTarget(e.target.value)}
              />
            </div>

            <button type="button" className="btn-block" onClick={saveBudgetTarget}>
              保存参考预算
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Discover;
