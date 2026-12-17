import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useCategoryStore } from '../stores/categoryStore';
import { toast } from '../stores/toastStore';

const CARD_VARIANTS = ['pb-mint-card', 'pb-lilac-card', 'pb-butter-card'];

const BudgetPage = () => {
  const navigate = useNavigate();
  const categories = useCategoryStore(s => s.expense);
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [editValue, setEditValue] = useState('');

  const monthStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

  useEffect(() => {
    loadBudgets();
  }, [currentYear, currentMonth]);

  const loadBudgets = async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/budgets/progress?month=${monthStr}`, { auth: true });
      setBudgets(data || []);
    } catch (e) {
      console.error('Failed to load budgets', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleMonth = (delta) => {
    let y = currentYear;
    let m = currentMonth + delta;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setCurrentYear(y);
    setCurrentMonth(m);
  };

  const handleSetBudget = async () => {
    if (!editingBudget || !editValue) return;
    const amount = parseFloat(editValue);
    if (isNaN(amount) || amount <= 0) {
      toast.error('请输入有效金额');
      return;
    }
    try {
      await apiFetch('/budgets', {
        method: 'PUT',
        auth: true,
        body: {
          categoryId: editingBudget.categoryId || editingBudget.id,
          month: monthStr,
          amount
        }
      });
      toast.success('预算已更新');
      setEditingBudget(null);
      loadBudgets();
    } catch (e) {
      toast.error('设置失败: ' + e.message);
    }
  };

  const handleDeleteBudget = async (budgetId) => {
    try {
      await apiFetch(`/budgets/${budgetId}`, { method: 'DELETE', auth: true });
      toast.success('预算已删除');
      loadBudgets();
    } catch (e) {
      toast.error('删除失败: ' + e.message);
    }
  };

  const budgetMap = useMemo(() => {
    const map = {};
    budgets.forEach(b => { map[b.categoryId] = b; });
    return map;
  }, [budgets]);

  const totalBudget = useMemo(
    () => budgets.reduce((sum, b) => sum + parseFloat(b.budgetAmount || 0), 0),
    [budgets]
  );

  const totalSpent = useMemo(
    () => budgets.reduce((sum, b) => sum + parseFloat(b.spent || 0), 0),
    [budgets]
  );

  const budgetCategories = useMemo(() => {
    return categories
      .map(cat => {
        const budget = budgetMap[cat.id];
        return {
          ...cat,
          budgetId: budget?.id,
          budgetAmount: budget ? parseFloat(budget.budgetAmount) : 0,
          spent: budget ? parseFloat(budget.spent) : 0,
          percentage: budget ? budget.percentage : 0,
          hasBudget: !!budget
        };
      })
      .sort((a, b) => b.budgetAmount - a.budgetAmount);
  }, [categories, budgetMap]);

  const budgetedList = budgetCategories.filter(c => c.hasBudget);
  const unbudgetedList = budgetCategories.filter(c => !c.hasBudget);

  const startEditing = (cat) => {
    setEditingBudget(cat);
    setEditValue(cat.budgetAmount > 0 ? String(cat.budgetAmount) : '');
  };

  return (
    <div id="page-budgets" className="page-fullscreen">
      <div className="common-header">
        <span className="back-btn" onClick={() => navigate('/user')}>
          <i className="fas fa-chevron-left"></i>
        </span>
        <div className="header-title">分类预算</div>
        <div style={{ width: 34 }}></div>
      </div>

      <div className="page" style={{ paddingBottom: 32 }}>
        {/* Month Stepper */}
        <div className="pb-surface-card" style={{ padding: '10px 14px' }}>
          <div className="pb-spread">
            <button type="button" className="pb-icon-btn" onClick={() => toggleMonth(-1)}>
              <i className="fas fa-chevron-left"></i>
            </button>
            <b style={{ fontSize: 16 }}>{currentYear}年{currentMonth}月</b>
            <button type="button" className="pb-icon-btn" onClick={() => toggleMonth(1)}>
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>

        {/* Total Summary Pastel Card */}
        <div className="pb-butter-card">
          <div className="pb-spread">
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--pb-ink-2)' }}>本月预算总额</span>
            <span className="pb-tag t-num">
              {totalBudget > 0 ? `${((totalSpent / totalBudget) * 100).toFixed(0)}%` : '未设置'}
            </span>
          </div>
          <div className="pb-spread" style={{ alignItems: 'baseline' }}>
            <div className="t-num" style={{ fontSize: 28, fontWeight: 750 }}>¥{totalBudget.toFixed(2)}</div>
            <span className="t-num" style={{ fontSize: 13, color: 'var(--pb-ink-2)' }}>
              已用 ¥{totalSpent.toFixed(2)}
            </span>
          </div>
          {totalBudget > 0 && (
            <>
              <div className="pb-progress-track">
                <div
                  className={`pb-progress-fill ${totalSpent > totalBudget ? 'is-over' : ''}`}
                  style={{ width: `${Math.min(100, (totalSpent / totalBudget) * 100)}%` }}
                ></div>
              </div>
              <div className="pb-spread" style={{ fontSize: 12, color: 'var(--pb-ink-2)' }}>
                <span>预算控制状态</span>
                <span className="t-num" style={{ fontWeight: 700, color: totalSpent > totalBudget ? 'var(--pb-danger)' : 'var(--pb-ink)' }}>
                  {totalSpent > totalBudget
                    ? `超支 ¥${(totalSpent - totalBudget).toFixed(2)}`
                    : `剩余 ¥${(totalBudget - totalSpent).toFixed(2)}`}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Budgeted Categories in Pastelblock Mint / Lilac / Butter Cards */}
        {loading && budgetCategories.length === 0 ? (
          <div className="pb-surface-card" style={{ textAlign: 'center', color: 'var(--pb-muted)' }}>
            加载预算中...
          </div>
        ) : (
          <>
            {budgetedList.map((cat, index) => (
              <div
                key={cat.id}
                className={CARD_VARIANTS[index % CARD_VARIANTS.length]}
                style={{ cursor: 'pointer' }}
                onClick={() => startEditing(cat)}
              >
                <div className="pb-spread">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="pb-icon-btn" style={{ background: 'var(--pb-bg)' }}>
                      <i className={`fas ${cat.icon}`}></i>
                    </div>
                    <b style={{ fontSize: 15.5 }}>{cat.name}</b>
                  </div>
                  <b className="t-num" style={{ fontSize: 15 }}>
                    ¥{cat.spent.toFixed(0)} <span style={{ opacity: 0.55 }}>/ ¥{cat.budgetAmount.toFixed(0)}</span>
                  </b>
                </div>
                <div className="pb-progress-track">
                  <div
                    className={`pb-progress-fill ${cat.percentage > 100 ? 'is-over' : cat.percentage > 80 ? 'is-warn' : ''}`}
                    style={{ width: `${Math.min(100, cat.percentage)}%` }}
                  ></div>
                </div>
                <div className="pb-spread" style={{ fontSize: 12, color: 'var(--pb-ink-2)' }}>
                  <span>
                    {cat.spent > cat.budgetAmount
                      ? `超支 ¥${(cat.spent - cat.budgetAmount).toFixed(0)}`
                      : `本月剩余 ¥${(cat.budgetAmount - cat.spent).toFixed(0)}`}
                  </span>
                  <span className="t-num" style={{ fontWeight: 700 }}>{cat.percentage.toFixed(0)}% · 点击调整</span>
                </div>
              </div>
            ))}

            {unbudgetedList.length > 0 && (
              <div className="pb-surface-card">
                <div className="pb-spread">
                  <b style={{ fontSize: 14.5 }}>未设置预算分类</b>
                  <span className="pb-sub">点击添加限额</span>
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {unbudgetedList.map(cat => (
                    <div
                      key={cat.id}
                      className="record-item"
                      onClick={() => startEditing(cat)}
                    >
                      <div className="cat-icon is-mint">
                        <i className={`fas ${cat.icon}`}></i>
                      </div>
                      <div className="record-info">
                        <div className="record-title">{cat.name}</div>
                      </div>
                      <span className="pb-pill-btn" style={{ height: 28, fontSize: 11.5 }}>+ 设预算</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Edit Budget Bottom Sheet */}
      {editingBudget && (
        <div className="pb-sheet-backdrop" onClick={() => setEditingBudget(null)}>
          <div className="pb-sheet" onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: 'center' }}>
              <div className="cat-icon is-lilac" style={{ margin: '0 auto 10px', width: 48, height: 48, fontSize: 20 }}>
                <i className={`fas ${editingBudget.icon}`}></i>
              </div>
              <b style={{ fontSize: 17 }}>{editingBudget.name}</b>
              {editingBudget.hasBudget && (
                <div className="pb-sub" style={{ marginTop: 4 }}>已花费 ¥{editingBudget.spent.toFixed(2)}</div>
              )}
            </div>

            <div>
              <label className="form-label">预算金额 (¥)</label>
              <input
                type="number"
                className="pb-input t-num"
                style={{ fontSize: 22, fontWeight: 700, textAlign: 'center', height: 54 }}
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                placeholder="输入金额"
                step="0.01"
                min="0"
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {editingBudget.hasBudget && (
                <button
                  type="button"
                  className="btn-block is-outline"
                  style={{ flex: 1, borderColor: 'var(--pb-danger)', color: 'var(--pb-danger)' }}
                  onClick={() => {
                    handleDeleteBudget(editingBudget.budgetId || editingBudget.id);
                    setEditingBudget(null);
                  }}
                >
                  删除预算
                </button>
              )}
              <button type="button" className="btn-block" style={{ flex: 1 }} onClick={handleSetBudget}>
                保存预算
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BudgetPage;
