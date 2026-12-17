import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { formatDate, formatAmount } from '../utils/format';
import { useAuthStore } from '../stores/authStore';
import { useCategoryStore } from '../stores/categoryStore';
import { useAppStore } from '../stores/appStore';
import { toast } from '../stores/toastStore';
import { SkeletonRecordRow } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import confetti from 'canvas-confetti';

const AI_PRESETS = [
  '今天早高峰打车花了 24.5 元',
  '在瑞幸买了两杯咖啡 38 元',
  '订阅开发工具月卡 68 元',
];

const PASTEL_TONES = ['is-mint', 'is-lilac', 'is-butter'];

const Home = () => {
  const user = useAuthStore(s => s.user);
  const isDemo = useAuthStore(s => s.isDemo);
  const expenseCategories = useCategoryStore(s => s.expense);
  const incomeCategories = useCategoryStore(s => s.income);
  const refreshSignal = useAppStore(s => s.refreshSignal);
  const currentDate = useAppStore(s => s.currentDate);
  const setCurrentDate = useAppStore(s => s.setCurrentDate);
  const triggerRefresh = useAppStore(s => s.triggerRefresh);
  const navigate = useNavigate();

  const [stats, setStats] = useState({ totalExpense: 0, totalIncome: 0, balance: 0 });
  const [records, setRecords] = useState([]);
  const [budgetProgress, setBudgetProgress] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'expense' | 'income'
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());
  const [actionRecord, setActionRecord] = useState(null);

  // AI Quick Entry Modal state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiParsing, setAiParsing] = useState(false);
  const [aiDraft, setAiDraft] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  const categoryMap = useMemo(() => {
    const map = {};
    [...expenseCategories, ...incomeCategories].forEach(cat => {
      map[cat.id] = cat;
    });
    return map;
  }, [expenseCategories, incomeCategories]);

  useEffect(() => {
    loadData();
  }, [year, month, refreshSignal]);

  const loadData = async () => {
    setLoading(true);
    try {
      const monthStr = String(month).padStart(2, '0');
      const lastDay = new Date(year, month, 0).getDate();
      const startDate = `${year}-${monthStr}-01`;
      const endDate = `${year}-${monthStr}-${lastDay}`;
      const monthLabel = `${year}-${monthStr}`;

      const [rawRecords, monthlyStats, budgetData] = await Promise.all([
        apiFetch(`/records?startDate=${startDate}&endDate=${endDate}`, { auth: true }),
        apiFetch(`/statistics/monthly-overview?year=${year}&month=${month}`, { auth: true }),
        apiFetch(`/budgets/progress?month=${monthLabel}`, { auth: true })
      ]);

      setRecords(rawRecords || []);
      setStats(monthlyStats || { totalExpense: 0, totalIncome: 0, balance: 0 });
      setBudgetProgress(budgetData || []);
    } catch (e) {
      console.error('Failed to load home data', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRecord = async (record) => {
    try {
      await apiFetch(`/records/${record.id}`, { method: 'DELETE', auth: true });
      toast.success('已移入回收站');
      setActionRecord(null);
      triggerRefresh();
    } catch (e) {
      toast.error('删除失败: ' + e.message);
    }
  };

  const handleAiParse = async () => {
    if (!aiText.trim()) return toast.error('请输入消费描述');
    setAiParsing(true);
    setAiDraft(null);
    try {
      const aiData = await apiFetch('/ai/parse', {
        method: 'POST',
        body: { text: aiText.trim() },
        auth: true,
      });
      setAiDraft(aiData);
    } catch (e) {
      toast.error('AI 解析失败: ' + e.message);
    } finally {
      setAiParsing(false);
    }
  };

  const handleAiConfirm = async () => {
    if (!aiDraft) return;
    const pool = aiDraft.type === 'income' ? incomeCategories : expenseCategories;
    const fallbackPool = pool.length ? pool : [...expenseCategories, ...incomeCategories];
    const targetCat =
      fallbackPool.find(
        c => c.name.includes(aiDraft.category) || String(aiDraft.category).includes(c.name)
      ) || fallbackPool[0];
    if (!targetCat) return toast.error('未找到可用分类');

    try {
      await apiFetch('/records', {
        method: 'POST',
        auth: true,
        body: {
          categoryId: targetCat.id,
          amount: parseFloat(aiDraft.amount),
          type: aiDraft.type || 'expense',
          remark: `${aiDraft.remark || aiText.trim()} · AI`,
          recordDate: new Date().toISOString().split('T')[0],
        },
      });
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 } });
      toast.success('已智能入账');
      setAiOpen(false);
      setAiText('');
      setAiDraft(null);
      triggerRefresh();
    } catch (e) {
      toast.error('入账失败: ' + e.message);
    }
  };

  // Dynamic 6-day pill bars for mint card
  const trendBars = useMemo(() => {
    const dayTotals = {};
    records
      .filter(r => r.type === 'expense')
      .forEach(r => {
        dayTotals[r.recordDate] = (dayTotals[r.recordDate] || 0) + parseFloat(r.amount || 0);
      });

    const days = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`;
      days.push({ ymd, label, amount: dayTotals[ymd] || 0 });
    }
    const maxVal = Math.max(...days.map(d => d.amount), 1);
    const avgVal = days.reduce((s, d) => s + d.amount, 0) / 6;
    return {
      avg: avgVal,
      items: days.map(d => ({
        ...d,
        heightPct: d.amount > 0 ? Math.max(30, Math.round((d.amount / maxVal) * 100)) : 26,
        isHighlight: d.amount >= avgVal && d.amount > 0,
      })),
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (filterType === 'all') return records;
    return records.filter(r => r.type === filterType);
  }, [records, filterType]);

  const groupedRecords = useMemo(() => {
    const grouped = {};
    filteredRecords.forEach(record => {
      const dateKey = record.recordDate;
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(record);
    });
    return Object.entries(grouped).sort((a, b) => new Date(b[0]) - new Date(a[0]));
  }, [filteredRecords]);

  const handleSelectMonth = (m) => {
    setCurrentDate(new Date(pickerYear, m - 1, 1));
    setShowMonthPicker(false);
  };

  const balanceNum = parseFloat(stats.balance || 0);
  const balanceAbs = Math.abs(balanceNum).toFixed(2);
  const [balInt, balDec] = balanceAbs.split('.');
  const totalBudget = budgetProgress.reduce((s, b) => s + parseFloat(b.budgetAmount || 0), 0);
  const totalBudgetSpent = budgetProgress.reduce((s, b) => s + parseFloat(b.spent || 0), 0);
  const budgetPct = totalBudget > 0 ? Math.min(100, (totalBudgetSpent / totalBudget) * 100) : 0;
  const isOverBudget = totalBudget > 0 && totalBudgetSpent > totalBudget;

  return (
    <div id="page-home" className="page">
      {/* Top Greeting & Month Selector */}
      <div className="pb-header">
        <div>
          <div className="pb-title">Hey, {user?.nickname || user?.username || '朋友'}!</div>
          <div className="pb-sub">
            {isDemo ? '本地演示模式 · ' : ''}
            {isOverBudget ? '本月预算已超支，注意控制支出' : '本月预算很健康'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="pb-pill-btn"
            onClick={() => { setPickerYear(year); setShowMonthPicker(true); }}
          >
            <span>{year}年{month}月</span>
            <i className="fas fa-chevron-down" style={{ fontSize: 10 }}></i>
          </button>
          <button
            type="button"
            className="pb-pill-btn is-dark"
            onClick={() => { setAiOpen(true); setAiDraft(null); }}
          >
            <i className="fas fa-wand-magic-sparkles"></i>
            <span>AI 快记</span>
          </button>
        </div>
      </div>

      {/* Hero Available Balance */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="pb-sub">本月结余 ({year}年{month}月)</span>
        <div className="pb-spread" style={{ alignItems: 'baseline' }}>
          <div className="t-num" style={{ fontSize: 32, fontWeight: 750, letterSpacing: '-0.04em', lineHeight: 1.1 }}>
            {balanceNum < 0 ? '-' : ''}¥{Number(balInt).toLocaleString()}
            <span style={{ opacity: 0.42, fontSize: 22 }}>.{balDec}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, fontSize: 12, fontWeight: 650 }}>
            <span className="t-num" style={{ color: 'var(--pb-emerald)' }}>
              收 ¥{parseFloat(stats.totalIncome || 0).toFixed(0)}
            </span>
            <span className="t-num" style={{ color: 'var(--pb-ink-2)' }}>
              支 ¥{parseFloat(stats.totalExpense || 0).toFixed(0)}
            </span>
          </div>
        </div>
      </div>

      {/* Signature Pastelblock Joined Dual-Pill Action Bar */}
      <div className="joined-pair">
        <button type="button" className="joined-btn" onClick={() => navigate('/record')}>
          <i className="fas fa-plus" style={{ fontSize: 13 }}></i>
          <span>记一笔</span>
        </button>
        <div className="joined-knot" aria-hidden="true">⇄</div>
        <button type="button" className="joined-btn" onClick={() => navigate('/budgets')}>
          <i className="fas fa-sliders" style={{ fontSize: 13 }}></i>
          <span>调预算</span>
        </button>
      </div>

      {/* Mint Card: 6-Day Pill Bars Trend */}
      <div className="pb-mint-card">
        <div className="pb-spread">
          <b style={{ fontSize: 14.5 }}>近 6 日支出趋势</b>
          <span className="pb-tag t-num">日均 ¥{trendBars.avg.toFixed(0)}</span>
        </div>
        <div className="pill-bars">
          {trendBars.items.map(item => (
            <div key={item.ymd} className="pill-bar-col">
              <div
                className={`pill-bar t-num ${item.isHighlight ? '' : 'is-soft'}`}
                style={{ height: `${item.heightPct}%` }}
              >
                {item.amount > 0 ? `¥${Math.round(item.amount)}` : '0'}
              </div>
              <span className="pill-bar-label">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Butter Card: Monthly Budget Progress */}
      {budgetProgress.length > 0 && (
        <div
          className="pb-butter-card"
          style={{ cursor: 'pointer' }}
          onClick={() => navigate('/budgets')}
        >
          <div className="pb-spread">
            <b style={{ fontSize: 14.5 }}>本月总预算</b>
            <span className="pb-tag t-num">{budgetPct.toFixed(0)}%</span>
          </div>
          <div className="pb-progress-track">
            <div
              className={`pb-progress-fill ${isOverBudget ? 'is-over' : ''}`}
              style={{ width: `${budgetPct}%` }}
            ></div>
          </div>
          <div className="pb-spread" style={{ fontSize: 12, color: 'var(--pb-ink-2)' }}>
            <span className="t-num">已用 ¥{totalBudgetSpent.toFixed(0)} / ¥{totalBudget.toFixed(0)}</span>
            <span className="t-num" style={{ fontWeight: 700, color: isOverBudget ? 'var(--pb-danger)' : 'var(--pb-ink)' }}>
              {isOverBudget
                ? `超支 ¥${(totalBudgetSpent - totalBudget).toFixed(0)}`
                : `剩余 ¥${(totalBudget - totalBudgetSpent).toFixed(0)} ›`}
            </span>
          </div>
        </div>
      )}

      {/* Bills Filter Chips + Feed */}
      <div className="pb-spread" style={{ marginTop: 2 }}>
        <b style={{ fontSize: 15 }}>近期账单</b>
        <div className="pb-chip-row">
          {[
            { id: 'all', label: '全部' },
            { id: 'expense', label: '支出' },
            { id: 'income', label: '收入' },
          ].map(chip => (
            <button
              key={chip.id}
              type="button"
              className={`pb-chip ${filterType === chip.id ? 'is-active' : ''}`}
              onClick={() => setFilterType(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="record-list">
        {loading && records.length === 0 ? (
          <div>
            {[...Array(4)].map((_, i) => <SkeletonRecordRow key={i} />)}
          </div>
        ) : groupedRecords.length === 0 ? (
          <EmptyState
            icon="fa-box-open"
            title={`${year}年${month}月 暂无记录`}
            description="点击底部中间 + 按钮，或用上方 AI 快记新增一笔"
          />
        ) : (
          <div className="pb-bills-box">
            {groupedRecords.map(([date, dayRecords]) => {
              const dayTotal = dayRecords.reduce(
                (sum, r) => sum + (r.type === 'expense' ? parseFloat(r.amount) : 0),
                0
              );
              return (
                <div key={date}>
                  <div className="day-header">
                    <span>{formatDate(date)}</span>
                    <span className="t-num">支 ¥{dayTotal.toFixed(2)}</span>
                  </div>
                  {dayRecords.map((record, idx) => {
                    const cat = categoryMap[record.categoryId] || { icon: 'fa-circle', name: '未知' };
                    const tone = PASTEL_TONES[(record.categoryId + idx) % PASTEL_TONES.length];
                    return (
                      <div
                        key={record.id}
                        className="record-item"
                        onClick={() => setActionRecord(record)}
                      >
                        <div className={`cat-icon ${tone}`}>
                          <i className={`fas ${cat.icon}`}></i>
                        </div>
                        <div className="record-info">
                          <div className="record-title">{cat.name}</div>
                          <div className="record-remark">{record.remark || '点击编辑或删除'}</div>
                        </div>
                        <div className={`record-amount ${record.type === 'income' ? 'is-income' : ''}`}>
                          {formatAmount(record.amount, record.type)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Month Picker Sheet */}
      {showMonthPicker && (
        <div id="month-picker-overlay" className="pb-sheet-backdrop" onClick={() => setShowMonthPicker(false)}>
          <div className="pb-sheet" onClick={e => e.stopPropagation()}>
            <div className="year-control">
              <div className="year-btn" onClick={() => setPickerYear(y => y - 1)}>
                <i className="fas fa-chevron-left"></i>
              </div>
              <div>{pickerYear}年</div>
              <div className="year-btn" onClick={() => setPickerYear(y => y + 1)}>
                <i className="fas fa-chevron-right"></i>
              </div>
            </div>
            <div className="year-grid">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                <div
                  key={m}
                  className={`month-item ${pickerYear === year && m === month ? 'active' : ''}`}
                  onClick={() => handleSelectMonth(m)}
                >
                  {m}月
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Record Action Sheet */}
      {actionRecord && (
        <div className="pb-sheet-backdrop" onClick={() => setActionRecord(null)}>
          <div className="pb-sheet" onClick={e => e.stopPropagation()}>
            <div className="pb-spread">
              <b style={{ fontSize: 16 }}>
                {(categoryMap[actionRecord.categoryId]?.name || '账单记录')} · {formatAmount(actionRecord.amount, actionRecord.type)}
              </b>
              <span className="pb-sub">{actionRecord.recordDate}</span>
            </div>
            <p className="pb-sub">{actionRecord.remark || '暂无备注'}</p>
            <button
              type="button"
              className="btn-block"
              onClick={() => {
                useAppStore.getState().setEditingRecord(actionRecord);
                const id = actionRecord.id;
                setActionRecord(null);
                navigate('/edit-record/' + id);
              }}
            >
              <i className="fas fa-pen"></i> 编辑这条记录
            </button>
            <button
              type="button"
              className="btn-block is-outline"
              style={{ borderColor: 'var(--pb-danger)', color: 'var(--pb-danger)' }}
              onClick={() => handleDeleteRecord(actionRecord)}
            >
              <i className="fas fa-trash-alt"></i> 移入回收站
            </button>
          </div>
        </div>
      )}

      {/* AI Quick Entry Sheet (with ScreenBench ai-thought-pill) */}
      {aiOpen && (
        <div className="pb-sheet-backdrop" onClick={() => !aiParsing && setAiOpen(false)}>
          <div className="pb-sheet" onClick={e => e.stopPropagation()}>
            <div className="pb-spread">
              <b style={{ fontSize: 17 }}>AI 语音 / 自然语言快记</b>
              <button type="button" className="pb-icon-btn" onClick={() => setAiOpen(false)}>
                <i className="fas fa-xmark"></i>
              </button>
            </div>
            <div className="pb-chip-row">
              {AI_PRESETS.map(p => (
                <button
                  key={p}
                  type="button"
                  className="pb-chip"
                  style={{ fontSize: 11.5, height: 30 }}
                  onClick={() => { setAiText(p); setAiDraft(null); }}
                >
                  {p}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="pb-input"
              placeholder="例如：昨天买咖啡花了 38 元"
              value={aiText}
              onChange={e => setAiText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAiParse()}
            />

            {aiParsing && (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 0' }}>
                <div className="sb-atp">
                  <div className="sb-atp-in">
                    <span className="sb-atp-dot"></span>
                    <span>AI 正在识别金额与分类…</span>
                  </div>
                </div>
              </div>
            )}

            {aiDraft && !aiParsing && (
              <div className="pb-mint-card" style={{ gap: 6 }}>
                <div className="pb-spread">
                  <span className="pb-tag">{aiDraft.category}</span>
                  <b className="t-num" style={{ fontSize: 20 }}>¥{parseFloat(aiDraft.amount).toFixed(2)}</b>
                </div>
                <span className="pb-sub" style={{ color: 'var(--pb-ink-2)' }}>{aiDraft.remark}</span>
              </div>
            )}

            {!aiDraft ? (
              <button type="button" className="btn-block" onClick={handleAiParse} disabled={aiParsing}>
                {aiParsing ? '正在识别...' : '智能解析'}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn-block is-outline" style={{ flex: 1 }} onClick={() => setAiDraft(null)}>
                  重新识别
                </button>
                <button type="button" className="btn-block" style={{ flex: 1 }} onClick={handleAiConfirm}>
                  确认入账
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
