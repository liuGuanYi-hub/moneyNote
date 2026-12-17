import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { formatDate, formatAmount } from '../utils/format';
import { useCategoryStore } from '../stores/categoryStore';
import { toast } from '../stores/toastStore';
import EmptyState from '../components/EmptyState';

const RecycleBin = ({ onRestore }) => {
  const expenseCategories = useCategoryStore(s => s.expense);
  const incomeCategories = useCategoryStore(s => s.income);
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  const categoryMap = {};
  [...expenseCategories, ...incomeCategories].forEach(cat => {
    categoryMap[cat.id] = cat;
  });

  useEffect(() => {
    loadRecycleBin();
  }, []);

  const loadRecycleBin = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/records/recycle-bin', { auth: true });
      setRecords(data || []);
    } catch (e) {
      console.error('Failed to load recycle bin', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (id) => {
    try {
      await apiFetch(`/records/${id}/restore`, { method: 'POST', auth: true });
      toast.success('已恢复到账本');
      loadRecycleBin();
      if (onRestore) onRestore();
    } catch (e) {
      toast.error('恢复失败: ' + e.message);
    }
  };

  const handlePermanentDelete = async (id) => {
    try {
      await apiFetch(`/records/${id}/permanent`, { method: 'DELETE', auth: true });
      toast.success('已彻底删除');
      loadRecycleBin();
    } catch (e) {
      toast.error('删除失败: ' + e.message);
    }
  };

  return (
    <div id="page-recycle-bin" className="page-fullscreen">
      <div className="common-header">
        <span className="back-btn" onClick={() => navigate('/user')}>
          <i className="fas fa-chevron-left"></i>
        </span>
        <div className="header-title">回收站</div>
        <div style={{ width: 34 }}></div>
      </div>

      <div id="recycle-bin-content" className="page" style={{ paddingBottom: 32 }}>
        {loading ? (
          <div>
            {[...Array(3)].map((_, i) => (
              <div key={i} className="skeleton skeleton-card" style={{ height: 74 }} />
            ))}
          </div>
        ) : records.length === 0 ? (
          <EmptyState icon="fa-trash-alt" title="回收站空空如也" description="删除的记录会暂存在这里" />
        ) : (
          <div className="pb-bills-box">
            {records.map(record => {
              const cat = categoryMap[record.categoryId] || { icon: 'fa-circle', name: '未知' };
              return (
                <div key={record.id} className="record-item" style={{ cursor: 'default' }}>
                  <div className="cat-icon is-butter">
                    <i className={`fas ${cat.icon}`}></i>
                  </div>
                  <div className="record-info">
                    <div className="record-title">{cat.name}</div>
                    <div className="record-remark">
                      {formatDate(record.recordDate)} · {formatAmount(record.amount, record.type)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="pb-pill-btn is-dark"
                      style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
                      onClick={() => handleRestore(record.id)}
                    >
                      恢复
                    </button>
                    <button
                      type="button"
                      className="pb-pill-btn"
                      style={{ height: 30, padding: '0 10px', fontSize: 11.5, borderColor: 'var(--pb-danger)', color: 'var(--pb-danger)' }}
                      onClick={() => handlePermanentDelete(record.id)}
                    >
                      销毁
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecycleBin;
