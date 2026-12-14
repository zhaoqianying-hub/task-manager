/**
 * 智能任务管理系统 —— 后端 API（Express，可直接作为 Vercel Serverless Function 使用）
 *
 * GET    /api/tasks?priority=高     任务列表（按 created_at 倒序，可按优先级筛选）
 * POST   /api/tasks                 { title, priority }  新建任务
 * PATCH  /api/tasks/:id             { completed }         设置完成状态
 * POST   /api/tasks/:id/toggle                            切换完成状态
 * DELETE /api/tasks/:id                                   删除任务
 * GET    /api/health                                      健康检查
 */
const express = require('express');
const { getSupabase } = require('../lib/supabase');

const app = express();
app.use(express.json());

const PRIORITIES = ['高', '中', '低'];

function sendError(res, err, fallbackMessage) {
  const message = err && err.message ? err.message : String(err);
  // Supabase 常见错误翻译成学生看得懂的中文提示
  if (/row-level security/i.test(message)) {
    return res.status(500).json({
      error: '数据被 RLS 策略拦截：请到 Supabase SQL Editor 重新执行 RLS 策略 SQL（文档 4.3 节）',
      detail: message,
    });
  }
  if (/relation .*tasks.* does not exist/i.test(message)) {
    return res.status(500).json({
      error: '找不到 tasks 表：请先执行建表 SQL（文档 4.2 节）',
      detail: message,
    });
  }
  if (err && err.code === 'MISSING_ENV') {
    return res.status(500).json({ error: message });
  }
  return res.status(500).json({ error: fallbackMessage, detail: message });
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
  });
});

// 任务列表
app.get('/api/tasks', async (req, res) => {
  try {
    const supabase = getSupabase();
    let query = supabase
      .from('tasks')
      .select('id,title,priority,completed,created_at')
      .order('created_at', { ascending: false });

    const { priority } = req.query;
    if (priority && priority !== '全部') {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: 'priority 只能是 高 / 中 / 低' });
      }
      query = query.eq('priority', priority);
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    sendError(res, err, '查询任务失败');
  }
});

// 新建任务
app.post('/api/tasks', async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const priority = req.body?.priority || '中';

    if (!title) return res.status(400).json({ error: '任务标题不能为空' });
    if (!PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'priority 只能是 高 / 中 / 低' });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('tasks')
      .insert({ title, priority })
      .select('id,title,priority,completed,created_at')
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    sendError(res, err, '添加任务失败');
  }
});

// 设置完成状态
app.patch('/api/tasks/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'id 必须是数字' });
    if (typeof req.body?.completed !== 'boolean') {
      return res.status(400).json({ error: 'completed 必须是布尔值' });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('tasks')
      .update({ completed: req.body.completed })
      .eq('id', id)
      .select('id,title,priority,completed,created_at')
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: '任务不存在' });
    res.json(data);
  } catch (err) {
    sendError(res, err, '更新任务失败');
  }
});

// 切换完成状态
app.post('/api/tasks/:id/toggle', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'id 必须是数字' });

    const supabase = getSupabase();
    const { data: current, error: readError } = await supabase
      .from('tasks')
      .select('completed')
      .eq('id', id)
      .maybeSingle();

    if (readError) throw readError;
    if (!current) return res.status(404).json({ error: '任务不存在' });

    const { data, error } = await supabase
      .from('tasks')
      .update({ completed: !current.completed })
      .eq('id', id)
      .select('id,title,priority,completed,created_at')
      .maybeSingle();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    sendError(res, err, '切换状态失败');
  }
});

// 删除任务
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'id 必须是数字' });

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: '任务不存在' });
    res.json({ ok: true, id });
  } catch (err) {
    sendError(res, err, '删除任务失败');
  }
});

// 未匹配的 /api 路径
app.use('/api', (req, res) => res.status(404).json({ error: '接口不存在' }));

module.exports = app;
