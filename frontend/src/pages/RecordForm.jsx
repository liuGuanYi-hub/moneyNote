import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { apiFetch } from '../services/api';
import { useCategoryStore } from '../stores/categoryStore';
import { toast } from '../stores/toastStore';

const RecordForm = ({ onSuccess }) => {
  const expenseCategories = useCategoryStore(s => s.expense);
  const incomeCategories = useCategoryStore(s => s.income);
  const navigate = useNavigate();
  const [amountStr, setAmountStr] = useState('0.00');
  const [currentType, setCurrentType] = useState('expense');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [remark, setRemark] = useState('');
  const [loading, setLoading] = useState(false);

  const cats = useMemo(
    () => (currentType === 'income' ? incomeCategories : expenseCategories) || [],
    [expenseCategories, incomeCategories, currentType]
  );

  const activeCategoryId = selectedCategoryId ?? cats[0]?.id ?? null;

  const selectedCat = useMemo(
    () => cats.find(c => c.id === activeCategoryId) || cats[0] || { icon: 'fa-question', name: '未知' },
    [cats, activeCategoryId]
  );

  const handleInput = (val) => {
    setAmountStr(prev => {
      if (prev === '0.00') return val === '.' ? '0.' : val;
      if (val === '.' && prev.includes('.')) return prev;
      return prev + val;
    });
  };

  const handleDel = () => {
    setAmountStr(prev => (prev.length > 1 ? prev.slice(0, -1) : '0.00'));
  };

  const handleClear = () => {
    setAmountStr('0.00');
  };

  const handleSubmit = async () => {
    const amount = parseFloat(amountStr);
    if (amount <= 0 || !activeCategoryId) {
      toast.error('请选择分类并输入有效金额');
      return;
    }

    setLoading(true);
    try {
      const recordDate = new Date().toISOString().split('T')[0];

      await apiFetch('/records', {
        method: 'POST',
        auth: true,
        body: {
          categoryId: activeCategoryId,
          amount,
          type: currentType,
          remark,
          recordDate
        }
      });

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.9 },
        shapes: ['circle'],
        colors: ['#14a68e', '#f59e0b', '#c4b5fd']
      });

      setTimeout(() => {
        if (onSuccess) onSuccess();
        navigate('/');
      }, 400);
    } catch (e) {
      toast.error('记账失败: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="page-record" className="page-fullscreen">
      <div className="record-header-bar">
        <span className="back-btn" onClick={() => navigate('/')}>
          <i className="fas fa-chevron-left"></i>
        </span>
        <div className="type-switch">
          <div
            className={`type-btn ${currentType === 'expense' ? 'active' : ''}`}
            onClick={() => { setCurrentType('expense'); setSelectedCategoryId(null); }}
          >
            支出
          </div>
          <div
            className={`type-btn ${currentType === 'income' ? 'active' : ''}`}
            onClick={() => { setCurrentType('income'); setSelectedCategoryId(null); }}
          >
            收入
          </div>
        </div>
        <div style={{ width: 34 }}></div>
      </div>

      <div className="category-grid">
        {cats.map(cat => (
          <div
            key={cat.id}
            className={`cat-item ${activeCategoryId === cat.id ? 'selected' : ''}`}
            onClick={() => setSelectedCategoryId(cat.id)}
          >
            <div className="cat-circle"><i className={`fas ${cat.icon}`}></i></div>
            <div className="cat-name">{cat.name}</div>
          </div>
        ))}
      </div>

      <div className="keyboard-area">
        <div className="input-display">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
            <div className="cat-icon is-mint" style={{ width: 36, height: 36 }}>
              <i className={`fas ${selectedCat.icon}`}></i>
            </div>
            <span>{selectedCat.name}</span>
          </div>
          <div className="input-value">¥{amountStr}</div>
        </div>
        <div style={{ padding: '10px 16px', borderTop: '1px solid var(--pb-line)' }}>
          <input
            type="text"
            className="pb-input"
            style={{ height: 38 }}
            placeholder="添加备注（可选）"
            value={remark}
            onChange={e => setRemark(e.target.value)}
          />
        </div>
        <div className="keypad">
          <div className="nums">
            <div className="key" onClick={() => handleInput('7')}>7</div>
            <div className="key" onClick={() => handleInput('8')}>8</div>
            <div className="key" onClick={() => handleInput('9')}>9</div>
            <div className="key" onClick={() => handleInput('4')}>4</div>
            <div className="key" onClick={() => handleInput('5')}>5</div>
            <div className="key" onClick={() => handleInput('6')}>6</div>
            <div className="key" onClick={() => handleInput('1')}>1</div>
            <div className="key" onClick={() => handleInput('2')}>2</div>
            <div className="key" onClick={() => handleInput('3')}>3</div>
            <div className="key" onClick={() => handleInput('.')}>.</div>
            <div className="key" onClick={() => handleInput('0')}>0</div>
            <div className="key" onClick={handleClear}>清空</div>
          </div>
          <div className="ops">
            <div className="key" onClick={handleDel}><i className="fas fa-backspace"></i></div>
            <div className="key-ok" onClick={handleSubmit} style={{ opacity: loading ? 0.7 : 1 }}>
              {loading ? '...' : '完成'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecordForm;
