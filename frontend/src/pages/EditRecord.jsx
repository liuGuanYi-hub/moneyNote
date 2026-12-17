import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useCategoryStore } from '../stores/categoryStore';
import { useAppStore } from '../stores/appStore';
import { toast } from '../stores/toastStore';

const EditRecord = ({ onSuccess }) => {
  const expenseCategories = useCategoryStore(s => s.expense);
  const incomeCategories = useCategoryStore(s => s.income);
  const record = useAppStore(s => s.editingRecord);
  const navigate = useNavigate();
  const [amount, setAmount] = useState(record?.amount || 0);
  const [categoryId, setCategoryId] = useState(record?.categoryId || '');
  const [recordDate, setRecordDate] = useState(record?.recordDate || '');
  const [remark, setRemark] = useState(record?.remark || '');
  const [loading, setLoading] = useState(false);

  const isExpense = record?.type === 'expense';
  const cats = isExpense ? expenseCategories : incomeCategories;

  const handleSave = async () => {
    if (!amount || !categoryId || !recordDate) return toast.error('请填写完整信息');

    setLoading(true);
    try {
      await apiFetch(`/records/${record.id}`, {
        method: 'PUT',
        auth: true,
        body: {
          categoryId: parseInt(categoryId, 10),
          amount: parseFloat(amount),
          type: record.type,
          remark,
          recordDate
        }
      });
      toast.success('修改已保存');
      if (onSuccess) onSuccess();
      navigate('/');
    } catch (e) {
      toast.error('修改失败: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  if (!record) return null;

  return (
    <div id="page-edit-record" className="page-fullscreen" style={{ zIndex: 500 }}>
      <div className="common-header">
        <span className="back-btn" onClick={() => navigate('/')}>
          <i className="fas fa-chevron-left"></i>
        </span>
        <div className="header-title">编辑记录</div>
        <div style={{ width: 34 }}></div>
      </div>

      <div className="page" style={{ paddingBottom: 32 }}>
        <div className="pb-mint-card" style={{ gap: 6 }}>
          <div className="pb-spread">
            <span className="pb-tag">{isExpense ? '支出账单' : '收入账单'}</span>
            <span className="pb-sub">{recordDate}</span>
          </div>
          <div className="t-num" style={{ fontSize: 28, fontWeight: 750 }}>
            ¥{parseFloat(amount || 0).toFixed(2)}
          </div>
        </div>

        <div className="pb-surface-card" style={{ gap: 14 }}>
          <div>
            <label className="form-label">修改金额 (¥)</label>
            <input
              type="number"
              className="pb-input t-num"
              value={amount}
              step="0.01"
              onChange={e => setAmount(e.target.value)}
              style={{ fontSize: 20, fontWeight: 700 }}
            />
          </div>
          <div>
            <label className="form-label">修改分类</label>
            <select
              className="pb-input"
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
            >
              {cats.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">修改日期</label>
            <input
              type="date"
              className="pb-input"
              value={recordDate}
              onChange={e => setRecordDate(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">备注说明</label>
            <input
              type="text"
              className="pb-input"
              value={remark}
              onChange={e => setRemark(e.target.value)}
              placeholder="补充点什么..."
            />
          </div>
        </div>

        <button type="button" className="btn-block" onClick={handleSave} disabled={loading}>
          {loading ? '保存中...' : '保存修改'}
        </button>
      </div>
    </div>
  );
};

export default EditRecord;
