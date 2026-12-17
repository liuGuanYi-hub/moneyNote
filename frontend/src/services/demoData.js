// 本地离线预览数据层（仅在用户主动点击「本地演示预览」时启用；真实登录完全走 Spring Boot 后端）

const formatYmd = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return formatYmd(d);
};

const DEMO_EXPENSE_CATS = [
  { id: 1, name: '餐饮与咖啡', type: 'expense', icon: 'fa-mug-hot' },
  { id: 2, name: '通勤与打车', type: 'expense', icon: 'fa-car-side' },
  { id: 3, name: '数码与订阅', type: 'expense', icon: 'fa-laptop' },
  { id: 4, name: '日用百货', type: 'expense', icon: 'fa-bag-shopping' },
  { id: 5, name: '书影娱乐', type: 'expense', icon: 'fa-film' },
  { id: 6, name: '住房水电', type: 'expense', icon: 'fa-house' },
];

const DEMO_INCOME_CATS = [
  { id: 101, name: '工资收入', type: 'income', icon: 'fa-wallet' },
  { id: 102, name: '副业奖金', type: 'income', icon: 'fa-sparkles' },
  { id: 103, name: '理财收益', type: 'income', icon: 'fa-chart-line' },
];

let demoNextId = 200;
let demoRecords = [
  { id: 11, categoryId: 1, amount: 32.0, type: 'expense', remark: 'Slow Morning 冰美式', recordDate: daysAgo(0), createdAt: `${daysAgo(0)}T09:12:00` },
  { id: 12, categoryId: 2, amount: 24.5, type: 'expense', remark: '早高峰地铁+打车', recordDate: daysAgo(0), createdAt: `${daysAgo(0)}T08:30:00` },
  { id: 13, categoryId: 4, amount: 118.0, type: 'expense', remark: '暖炉面包房与水果', recordDate: daysAgo(1), createdAt: `${daysAgo(1)}T18:40:00` },
  { id: 14, categoryId: 101, amount: 15800.0, type: 'income', remark: '本月工资到账', recordDate: daysAgo(2), createdAt: `${daysAgo(2)}T10:00:00` },
  { id: 15, categoryId: 3, amount: 198.0, type: 'expense', remark: '云存储与 AI 工具订阅', recordDate: daysAgo(2), createdAt: `${daysAgo(2)}T14:20:00` },
  { id: 16, categoryId: 1, amount: 88.0, type: 'expense', remark: '朋友小聚晚餐', recordDate: daysAgo(3), createdAt: `${daysAgo(3)}T20:10:00` },
  { id: 17, categoryId: 5, amount: 64.0, type: 'expense', remark: '周末电影两张', recordDate: daysAgo(4), createdAt: `${daysAgo(4)}T16:15:00` },
  { id: 18, categoryId: 6, amount: 2100.0, type: 'expense', remark: '本月房租水电', recordDate: daysAgo(5), createdAt: `${daysAgo(5)}T11:05:00` },
  { id: 19, categoryId: 1, amount: 48.0, type: 'expense', remark: '轻食午饭', recordDate: daysAgo(5), createdAt: `${daysAgo(5)}T12:20:00` },
  { id: 20, categoryId: 102, amount: 960.0, type: 'income', remark: '开源文档外包小单', recordDate: daysAgo(6), createdAt: `${daysAgo(6)}T21:00:00` },
];

let demoTrash = [
  { id: 99, categoryId: 4, amount: 42.0, type: 'expense', remark: '重复录入的日用品', recordDate: daysAgo(3), createdAt: `${daysAgo(3)}T15:00:00` },
];

let demoBudgets = [
  { id: 1, categoryId: 1, budgetAmount: 1500 },
  { id: 2, categoryId: 3, budgetAmount: 600 },
  { id: 3, categoryId: 4, budgetAmount: 1000 },
  { id: 4, categoryId: 2, budgetAmount: 500 },
];

const parseQuery = (path) => {
  const [pathname, search = ''] = path.split('?');
  return { pathname, params: new URLSearchParams(search) };
};

export async function handleDemoApi(path, { method = 'GET', body } = {}) {
  const { pathname, params } = parseQuery(path);

  if (pathname === '/categories') {
    const type = params.get('type');
    return type === 'income' ? DEMO_INCOME_CATS : DEMO_EXPENSE_CATS;
  }

  if (pathname === '/records' && method === 'GET') {
    const startDate = params.get('startDate');
    const endDate = params.get('endDate');
    return demoRecords.filter((r) => {
      if (startDate && r.recordDate < startDate) return false;
      if (endDate && r.recordDate > endDate) return false;
      return true;
    });
  }

  if (pathname === '/records' && method === 'POST') {
    const item = {
      id: ++demoNextId,
      categoryId: Number(body.categoryId),
      amount: Number(body.amount),
      type: body.type || 'expense',
      remark: body.remark || '',
      recordDate: body.recordDate || daysAgo(0),
      createdAt: new Date().toISOString(),
    };
    demoRecords = [item, ...demoRecords];
    return item;
  }

  if (pathname.startsWith('/records/') && method === 'PUT') {
    const id = Number(pathname.split('/')[2]);
    demoRecords = demoRecords.map((r) => (r.id === id ? { ...r, ...body, id } : r));
    return demoRecords.find((r) => r.id === id);
  }

  if (pathname.startsWith('/records/') && method === 'DELETE' && !pathname.endsWith('/permanent')) {
    const id = Number(pathname.split('/')[2]);
    const target = demoRecords.find((r) => r.id === id);
    if (target) {
      demoRecords = demoRecords.filter((r) => r.id !== id);
      demoTrash = [target, ...demoTrash];
    }
    return { ok: true };
  }

  if (pathname === '/records/recycle-bin') {
    return demoTrash;
  }

  if (pathname.endsWith('/restore') && method === 'POST') {
    const id = Number(pathname.split('/')[2]);
    const target = demoTrash.find((r) => r.id === id);
    if (target) {
      demoTrash = demoTrash.filter((r) => r.id !== id);
      demoRecords = [target, ...demoRecords];
    }
    return { ok: true };
  }

  if (pathname.endsWith('/permanent') && method === 'DELETE') {
    const id = Number(pathname.split('/')[2]);
    demoTrash = demoTrash.filter((r) => r.id !== id);
    return { ok: true };
  }

  if (pathname === '/statistics/monthly-overview') {
    const year = params.get('year');
    const month = String(params.get('month') || '').padStart(2, '0');
    const prefix = `${year}-${month}`;
    const list = demoRecords.filter((r) => r.recordDate.startsWith(prefix));
    const totalIncome = list.filter((r) => r.type === 'income').reduce((s, r) => s + Number(r.amount), 0);
    const totalExpense = list.filter((r) => r.type === 'expense').reduce((s, r) => s + Number(r.amount), 0);
    return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
  }

  if (pathname === '/statistics/category-distribution') {
    const year = params.get('year');
    const month = String(params.get('month') || '').padStart(2, '0');
    const prefix = `${year}-${month}`;
    const grouped = {};
    demoRecords
      .filter((r) => r.type === 'expense' && r.recordDate.startsWith(prefix))
      .forEach((r) => {
        grouped[r.categoryId] = (grouped[r.categoryId] || 0) + Number(r.amount);
      });
    return Object.entries(grouped).map(([categoryId, amount]) => ({
      categoryId: Number(categoryId),
      amount,
    }));
  }

  if (pathname === '/statistics/income-expense-comparison') {
    const now = new Date();
    const out = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = `${d.getMonth() + 1}月`;
      if (i === 0) {
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const list = demoRecords.filter((r) => r.recordDate.startsWith(prefix));
        out.push({
          monthLabel: label,
          income: list.filter((r) => r.type === 'income').reduce((s, r) => s + Number(r.amount), 0),
          expense: list.filter((r) => r.type === 'expense').reduce((s, r) => s + Number(r.amount), 0),
        });
      } else {
        out.push({
          monthLabel: label,
          income: 14200 + ((5 - i) * 600),
          expense: 3400 + ((i % 3) * 480),
        });
      }
    }
    return out;
  }

  if (pathname === '/budgets/progress') {
    const month = params.get('month');
    return demoBudgets.map((b) => {
      const spent = demoRecords
        .filter((r) => r.type === 'expense' && r.categoryId === b.categoryId && (!month || r.recordDate.startsWith(month)))
        .reduce((s, r) => s + Number(r.amount), 0);
      const percentage = b.budgetAmount > 0 ? (spent / b.budgetAmount) * 100 : 0;
      return {
        id: b.id,
        categoryId: b.categoryId,
        budgetAmount: b.budgetAmount,
        spent,
        percentage,
      };
    });
  }

  if (pathname === '/budgets' && method === 'PUT') {
    const existing = demoBudgets.find((b) => b.categoryId === body.categoryId);
    if (existing) {
      existing.budgetAmount = Number(body.amount);
    } else {
      demoBudgets.push({ id: ++demoNextId, categoryId: body.categoryId, budgetAmount: Number(body.amount) });
    }
    return { ok: true };
  }

  if (pathname.startsWith('/budgets/') && method === 'DELETE') {
    const id = Number(pathname.split('/')[2]);
    demoBudgets = demoBudgets.filter((b) => b.id !== id);
    return { ok: true };
  }

  if (pathname === '/ai/parse' && method === 'POST') {
    await new Promise((r) => setTimeout(r, 700));
    const text = String(body?.text || '');
    const match = text.match(/(\d+(?:\.\d+)?)/);
    const amount = match ? parseFloat(match[1]) : 38;
    const category = text.includes('打车') || text.includes('地铁')
      ? '通勤'
      : text.includes('订阅') || text.includes('软件')
        ? '数码'
        : '餐饮';
    return {
      amount,
      category,
      type: 'expense',
      remark: text.slice(0, 24) || 'AI 智能记账',
    };
  }

  return null;
}
