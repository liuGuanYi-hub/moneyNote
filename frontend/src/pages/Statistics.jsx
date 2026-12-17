import { useState, useEffect, useRef, useMemo } from 'react';
import * as echarts from 'echarts';
import { apiFetch } from '../services/api';
import { useCategoryStore } from '../stores/categoryStore';
import { useAppStore } from '../stores/appStore';
import { SkeletonStatCard, SkeletonChart } from '../components/Skeleton';

const Statistics = () => {
  const expenseCategories = useCategoryStore(s => s.expense);
  const incomeCategories = useCategoryStore(s => s.income);
  const currentDate = useAppStore(s => s.currentDate);
  const darkMode = useAppStore(s => s.darkMode);
  const [overview, setOverview] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 });
  const [loading, setLoading] = useState(false);
  const pieRef = useRef(null);
  const barRef = useRef(null);
  const pieChart = useRef(null);
  const barChart = useRef(null);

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
    loadStats();
    return () => {
      if (pieChart.current) { pieChart.current.dispose(); pieChart.current = null; }
      if (barChart.current) { barChart.current.dispose(); barChart.current = null; }
    };
  }, [year, month, darkMode]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const [ov, dist, comp] = await Promise.all([
        apiFetch(`/statistics/monthly-overview?year=${year}&month=${month}`, { auth: true }),
        apiFetch(`/statistics/category-distribution?year=${year}&month=${month}`, { auth: true }),
        apiFetch('/statistics/income-expense-comparison?months=6', { auth: true })
      ]);

      setOverview(ov || { totalIncome: 0, totalExpense: 0, balance: 0 });
      renderCharts(dist, comp);
    } catch (e) {
      console.error('Failed to load stats', e);
    } finally {
      setLoading(false);
    }
  };

  const renderCharts = (distribution, comparison) => {
    const inkColor = darkMode ? '#f5f6f8' : '#121417';
    const mutedColor = darkMode ? '#7c8394' : '#8a909e';
    const borderColor = darkMode ? '#181b22' : '#ffffff';

    if (!pieChart.current && pieRef.current) {
      pieChart.current = echarts.init(pieRef.current);
    }

    const pieData = (distribution || []).map(item => ({
      value: parseFloat(item.amount),
      name: categoryMap[item.categoryId]?.name || '未知'
    }));

    const tooltipStyle = {
      backgroundColor: darkMode ? '#222630' : '#ffffff',
      borderColor: darkMode ? 'rgba(255,255,255,0.12)' : 'rgba(18,20,23,0.08)',
      textStyle: { color: inkColor },
    };

    pieChart.current?.setOption({
      tooltip: { trigger: 'item', formatter: '{b} : ¥{c} ({d}%)', ...tooltipStyle },
      legend: { bottom: '0%', left: 'center', itemWidth: 10, itemHeight: 10, textStyle: { color: mutedColor } },
      color: ['#14a68e', '#8b5cf6', '#f59e0b', '#fb7185', '#38bdf8', '#a3e635'],
      series: [{
        type: 'pie',
        radius: ['48%', '72%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 8, borderColor, borderWidth: 3 },
        label: { show: false, position: 'center' },
        emphasis: {
          label: { show: true, fontSize: 16, fontWeight: 'bold', color: inkColor }
        },
        labelLine: { show: false },
        data: pieData.length > 0 ? pieData : [{ value: 0, name: '暂无数据' }]
      }]
    });

    if (!barChart.current && barRef.current) {
      barChart.current = echarts.init(barRef.current);
    }

    const months = (comparison || []).map(item => item.monthLabel).reverse();
    const incomes = (comparison || []).map(item => parseFloat(item.income || 0)).reverse();
    const expenses = (comparison || []).map(item => parseFloat(item.expense || 0)).reverse();

    barChart.current?.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...tooltipStyle },
      legend: { data: ['收入', '支出'], bottom: 0, textStyle: { color: mutedColor } },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
      xAxis: { type: 'category', data: months, axisTick: { show: false }, axisLabel: { color: mutedColor } },
      yAxis: { type: 'value', axisLabel: { color: mutedColor }, splitLine: { lineStyle: { type: 'dashed', color: darkMode ? '#2b303c' : '#e5e7eb' } } },
      series: [
        {
          name: '收入',
          type: 'bar',
          data: incomes,
          itemStyle: { color: '#14a68e', borderRadius: [8, 8, 0, 0] },
          barGap: '18%'
        },
        {
          name: '支出',
          type: 'bar',
          data: expenses,
          itemStyle: { color: '#8b5cf6', borderRadius: [8, 8, 0, 0] }
        }
      ]
    });
  };

  return (
    <div id="page-statistics" className="page">
      <div className="pb-header">
        <div>
          <div className="pb-title">收支洞察</div>
          <div className="pb-sub">{year}年{month}月财务分析</div>
        </div>
        <span className="pb-tag" style={{ background: 'var(--pb-lilac)' }}>ECharts 统计</span>
      </div>

      {loading && !overview.totalIncome && !overview.totalExpense ? (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
          </div>
          <SkeletonChart height={250} />
          <SkeletonChart height={260} />
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div className="pb-mint-card" style={{ padding: 14, borderRadius: 20, gap: 4 }}>
              <span className="pb-sub">总收入</span>
              <b className="t-num" style={{ fontSize: 16, color: 'var(--pb-emerald)' }}>
                ¥{parseFloat(overview.totalIncome || 0).toFixed(0)}
              </b>
            </div>
            <div className="pb-lilac-card" style={{ padding: 14, borderRadius: 20, gap: 4 }}>
              <span className="pb-sub">总支出</span>
              <b className="t-num" style={{ fontSize: 16 }}>
                ¥{parseFloat(overview.totalExpense || 0).toFixed(0)}
              </b>
            </div>
            <div className="pb-butter-card" style={{ padding: 14, borderRadius: 20, gap: 4 }}>
              <span className="pb-sub">结余</span>
              <b className="t-num" style={{ fontSize: 16 }}>
                ¥{parseFloat(overview.balance || 0).toFixed(0)}
              </b>
            </div>
          </div>

          <div className="pb-surface-card">
            <div className="pb-spread">
              <b style={{ fontSize: 15 }}>分类支出占比</b>
              <span className="pb-sub">{year}年{month}月</span>
            </div>
            <div ref={pieRef} style={{ width: '100%', height: 250 }}></div>
          </div>

          <div className="pb-surface-card">
            <div className="pb-spread">
              <b style={{ fontSize: 15 }}>近 6 月收支趋势</b>
              <span className="pb-sub">对比视图</span>
            </div>
            <div ref={barRef} style={{ width: '100%', height: 260 }}></div>
          </div>
        </>
      )}
    </div>
  );
};

export default Statistics;
