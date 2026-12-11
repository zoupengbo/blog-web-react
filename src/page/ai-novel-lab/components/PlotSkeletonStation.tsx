import React, { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  ApartmentOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useTheme } from '../../../context/themeContext';
import {
  PlotSkeletonBeat,
  PlotSkeletonItem,
  PlotSkeletonStats,
  createPlotSkeleton,
  deletePlotSkeleton,
  getPlotSkeletons,
  importPlotSkeletons,
  previewPlotSkeletonMix,
  togglePlotSkeletonStatus,
  updatePlotSkeleton,
} from '../services/labApi';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

/**
 * 积木池展示元数据映射
 */
const POOL_META: Record<string, { label: string; color: string }> = {
  A_business: { label: 'A池·事业破局', color: 'blue' },
  B_relationship: { label: 'B池·情感人情', color: 'magenta' },
  C_daily_comedy: { label: 'C池·日常喜剧', color: 'orange' },
  D_crisis_twist: { label: 'D池·危机反转', color: 'red' },
};

/**
 * 爆款剧情骨架库可视化管理工作台
 * 支持：四大积木池统计、多维筛选、启停开关、节拍展开查看、新增/编辑、JSON批量导入、一键模拟多线混搭预览。
 * 严格遵循暗黑模式自适应，绝不硬编码亮色背景导致反白不可见。
 */
export const PlotSkeletonStation: React.FC = () => {
  const { isDark } = useTheme();

  const [loading, setLoading] = useState<boolean>(false);
  const [list, setList] = useState<PlotSkeletonItem[]>([]);
  const [stats, setStats] = useState<PlotSkeletonStats>({
    total: 0,
    active: 0,
    volumeCount: 0,
    arcCount: 0,
    byPool: { A_business: 0, B_relationship: 0, C_daily_comedy: 0, D_crisis_twist: 0 },
  });

  // 筛选条件
  const [layerFilter, setLayerFilter] = useState<string>('');
  const [poolFilter, setPoolFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');

  // 新增/编辑弹窗状态
  const [editModalVisible, setEditModalVisible] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<PlotSkeletonItem | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [form] = Form.useForm();

  // 批量 JSON 导入弹窗
  const [importVisible, setImportVisible] = useState<boolean>(false);
  const [importJsonText, setImportJsonText] = useState<string>('');
  const [importing, setImporting] = useState<boolean>(false);

  // 模拟多线混搭预览弹窗
  const [mixVisible, setMixVisible] = useState<boolean>(false);
  const [mixLoading, setMixLoading] = useState<boolean>(false);
  const [mixGenre, setMixGenre] = useState<string>('都市');
  const [mixResult, setMixResult] = useState<any>(null);

  // 动态暗黑/亮色主题色卡
  const surfaceBg = isDark ? '#141923' : '#ffffff';
  const subSurfaceBg = isDark ? '#1b2230' : '#f7f9fc';
  const borderColor = isDark ? '#2a3345' : '#e6ebf2';
  const primaryText = isDark ? '#e6edf7' : '#1f2937';
  const secondaryText = isDark ? '#9aa6bd' : '#64748b';

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPlotSkeletons({
        layer: layerFilter || undefined,
        poolType: poolFilter || undefined,
        status: statusFilter || undefined,
        keyword: keyword.trim() || undefined,
      });
      if (res && res.code === 200) {
        setList(Array.isArray(res.data) ? res.data : []);
        if (res.stats) setStats(res.stats);
      }
    } catch (err: any) {
      message.error('加载剧情骨架库失败: ' + (err?.message || '网络异常'));
    } finally {
      setLoading(false);
    }
  }, [layerFilter, poolFilter, statusFilter, keyword]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleToggleStatus = async (item: PlotSkeletonItem) => {
    try {
      const res = await togglePlotSkeletonStatus(item.id);
      if (res && res.code === 200) {
        message.success(res.msg || '状态更新成功');
        fetchList();
      }
    } catch (err: any) {
      message.error('状态切换失败: ' + (err?.message || '请求错误'));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await deletePlotSkeleton(id);
      if (res && res.code === 200) {
        message.success('已删除该骨架');
        fetchList();
      }
    } catch (err: any) {
      message.error('删除失败: ' + (err?.message || '请求错误'));
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({
      layer: 'arc',
      poolType: 'A_business',
      genreTags: '都市, 搞钱',
      antiCopyGuard: '严禁照搬原著具体人名、道具与行业桥段，必须替换为本书原创设定。',
      beatsText: JSON.stringify(
        [
          {
            step: 1,
            role: '起势遇阻',
            goal: '推进核心目标时突发意外阻力',
            twistPoint: '对手抛出意料之外的筹码或条件',
            subplotWeave: 'B线配角无意中介入现场',
            hook: '主角顺水推舟留下反制伏笔',
          },
        ],
        null,
        2
      ),
    });
    setEditModalVisible(true);
  };

  const openEditModal = (item: PlotSkeletonItem) => {
    setEditingItem(item);
    form.setFieldsValue({
      code: item.code,
      title: item.title,
      layer: item.layer,
      poolType: item.poolType,
      genreTags: (item.genreTags || []).join(', '),
      summary: item.summary,
      antiCopyGuard: item.antiCopyGuard,
      sourceRef: item.sourceRef,
      beatsText: JSON.stringify(item.beats || [], null, 2),
    });
    setEditModalVisible(true);
  };

  const handleSaveForm = async () => {
    try {
      const values = await form.validateFields();
      let parsedBeats: PlotSkeletonBeat[] = [];
      try {
        parsedBeats = JSON.parse(values.beatsText || '[]');
        if (!Array.isArray(parsedBeats) || parsedBeats.length === 0) {
          message.warning('节拍 JSON 必须是非空数组');
          return;
        }
      } catch (_) {
        message.error('节拍 JSON 格式不合法，请检查逗号与引号');
        return;
      }

      const payload: Partial<PlotSkeletonItem> = {
        code: values.code?.trim(),
        title: values.title.trim(),
        layer: values.layer,
        poolType: values.poolType,
        genreTags: String(values.genreTags || '')
          .split(/[,，、\s]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        summary: values.summary?.trim() || '',
        antiCopyGuard: values.antiCopyGuard?.trim() || '',
        sourceRef: values.sourceRef?.trim() || '',
        beats: parsedBeats,
      };

      setSubmitting(true);
      const res = editingItem
        ? await updatePlotSkeleton(editingItem.id, payload)
        : await createPlotSkeleton(payload);

      if (res && res.code === 200) {
        message.success(editingItem ? '骨架更新已落盘' : '新骨架创建已落盘');
        setEditModalVisible(false);
        fetchList();
      } else {
        message.error(res?.msg || '保存失败');
      }
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error('保存失败: ' + (err?.message || '请求错误'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatchImport = async () => {
    try {
      const parsed = JSON.parse(importJsonText || '[]');
      const items = Array.isArray(parsed) ? parsed : parsed.items;
      if (!Array.isArray(items) || items.length === 0) {
        message.warning('请粘贴包含骨架对象的 JSON 数组');
        return;
      }
      setImporting(true);
      const res = await importPlotSkeletons({ items, overwriteByCode: false });
      if (res && res.code === 200) {
        message.success(res.msg || '批量导入成功');
        setImportVisible(false);
        setImportJsonText('');
        fetchList();
      } else {
        message.error(res?.msg || '导入失败');
      }
    } catch (_) {
      message.error('JSON 格式解析失败，请核对语法');
    } finally {
      setImporting(false);
    }
  };

  const handlePreviewMix = async (genreParam?: string) => {
    const targetGenre = genreParam || mixGenre;
    setMixVisible(true);
    setMixLoading(true);
    try {
      const res = await previewPlotSkeletonMix({
        category: targetGenre,
        currentChapter: 1,
        needVolume: true,
      });
      if (res && res.code === 200) {
        setMixResult(res.data);
      }
    } catch (err: any) {
      message.error('模拟抽取失败: ' + (err?.message || '请求异常'));
    } finally {
      setMixLoading(false);
    }
  };

  const columns = [
    {
      title: '骨架名称 / 编码',
      dataIndex: 'title',
      key: 'title',
      width: 280,
      render: (_: any, rec: PlotSkeletonItem) => (
        <div>
          <div style={{ fontWeight: 600, color: primaryText }}>{rec.title}</div>
          <div style={{ fontSize: 12, color: secondaryText, marginTop: 2 }}>
            <code>{rec.code}</code> · {rec.beats?.length || 0} 拍
          </div>
        </div>
      ),
    },
    {
      title: '层级 / 积木池',
      key: 'pool',
      width: 190,
      render: (_: any, rec: PlotSkeletonItem) => {
        const meta = POOL_META[rec.poolType] || { label: rec.poolType, color: 'default' };
        return (
          <Space size={4} wrap>
            <Tag color={rec.layer === 'volume' ? 'gold' : 'cyan'}>
              {rec.layer === 'volume' ? '宏观卷(30~50章)' : '中观弧(3~5章)'}
            </Tag>
            <Tag color={meta.color}>{meta.label}</Tag>
          </Space>
        );
      },
    },
    {
      title: '适用题材',
      dataIndex: 'genreTags',
      key: 'genreTags',
      width: 170,
      render: (tags: string[]) => (
        <Space size={4} wrap>
          {(tags || []).map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
        </Space>
      ),
    },
    {
      title: '实战反馈',
      key: 'feedback',
      width: 130,
      render: (_: any, rec: PlotSkeletonItem) => (
        <div style={{ fontSize: 12, color: primaryText }}>
          <div>调用：{rec.usageCount} 次</div>
          <div style={{ color: rec.avgScore >= 90 ? '#10b981' : secondaryText }}>
            均分：{rec.avgScore > 0 ? `${rec.avgScore} 分` : '待实战'}
          </div>
        </div>
      ),
    },
    {
      title: '启用',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (_: any, rec: PlotSkeletonItem) => (
        <Switch
          size="small"
          checked={rec.status === 'active'}
          onChange={() => handleToggleStatus(rec)}
        />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_: any, rec: PlotSkeletonItem) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEditModal(rec)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除这条剧情骨架吗？"
            onConfirm={() => handleDelete(rec.id)}
            okText="删除"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 顶部四大积木池统计概览 */}
      <Row gutter={[12, 12]}>
        {[
          { label: '启用骨架 / 总数', value: `${stats.active} / ${stats.total}`, color: '#06b6d4' },
          { label: 'A池 · 事业破局', value: stats.byPool.A_business, color: '#3b82f6' },
          { label: 'B池 · 情感人情', value: stats.byPool.B_relationship, color: '#ec4899' },
          { label: 'C池 · 日常喜剧', value: stats.byPool.C_daily_comedy, color: '#f59e0b' },
          { label: 'D池 · 危机反转', value: stats.byPool.D_crisis_twist, color: '#ef4444' },
          { label: '宏观卷骨架', value: stats.volumeCount, color: '#eab308' },
        ].map((card) => (
          <Col xs={12} sm={8} md={4} key={card.label}>
            <div
              style={{
                background: surfaceBg,
                border: `1px solid ${borderColor}`,
                borderRadius: 10,
                padding: '12px 14px',
              }}
            >
              <div style={{ fontSize: 12, color: secondaryText }}>{card.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: card.color, marginTop: 4 }}>
                {card.value}
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* 工具栏与筛选区 */}
      <Card
        size="small"
        style={{ background: surfaceBg, borderColor }}
        bodyStyle={{ padding: '12px 16px' }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          <Space wrap size={8}>
            <Select
              allowClear
              placeholder="全部层级"
              style={{ width: 130 }}
              value={layerFilter || undefined}
              onChange={(v) => setLayerFilter(v || '')}
              options={[
                { value: 'arc', label: '中观弧(3~5章)' },
                { value: 'volume', label: '宏观卷(30~50章)' },
              ]}
            />
            <Select
              allowClear
              placeholder="全部积木池"
              style={{ width: 150 }}
              value={poolFilter || undefined}
              onChange={(v) => setPoolFilter(v || '')}
              options={Object.entries(POOL_META).map(([k, v]) => ({ value: k, label: v.label }))}
            />
            <Select
              allowClear
              placeholder="全部状态"
              style={{ width: 110 }}
              value={statusFilter || undefined}
              onChange={(v) => setStatusFilter(v || '')}
              options={[
                { value: 'active', label: '已启用' },
                { value: 'disabled', label: '已禁用' },
              ]}
            />
            <Input.Search
              allowClear
              placeholder="搜索标题/编码/摘要"
              style={{ width: 210 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={fetchList}
            />
          </Space>

          <Space wrap size={8}>
            <Button icon={<ReloadOutlined />} onClick={fetchList}>
              刷新
            </Button>
            <Button icon={<ThunderboltOutlined />} onClick={() => handlePreviewMix()}>
              模拟多线混搭
            </Button>
            <Button icon={<UploadOutlined />} onClick={() => setImportVisible(true)}>
              JSON 批量导入
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
              新建骨架
            </Button>
          </Space>
        </div>
      </Card>

      {/* 骨架主列表（支持展开查看抽象节拍与换皮红线） */}
      <Card
        size="small"
        style={{ background: surfaceBg, borderColor }}
        bodyStyle={{ padding: 0 }}
      >
        <Table
          rowKey="id"
          loading={loading}
          dataSource={list}
          columns={columns}
          pagination={{ pageSize: 12, showTotal: (t) => `共 ${t} 条骨架` }}
          locale={{ emptyText: <Empty description="暂无剧情骨架，可点击右上角新建或导入" /> }}
          expandable={{
            expandedRowRender: (rec) => (
              <div
                style={{
                  background: subSurfaceBg,
                  border: `1px solid ${borderColor}`,
                  borderRadius: 8,
                  padding: 14,
                  color: primaryText,
                }}
              >
                <div style={{ marginBottom: 8 }}>
                  <Text strong style={{ color: primaryText }}>核心结构摘要：</Text>
                  <span style={{ color: primaryText }}>{rec.summary || '无'}</span>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <Text strong style={{ color: '#ef4444' }}>换皮防复刻红线：</Text>
                  <span style={{ color: secondaryText }}>{rec.antiCopyGuard || '无'}</span>
                </div>
                {rec.sourceRef && (
                  <div style={{ marginBottom: 10, fontSize: 12, color: secondaryText }}>
                    内部拆书溯源（绝不进入写手 Prompt）：{rec.sourceRef}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(rec.beats || []).map((b, i) => (
                    <div
                      key={i}
                      style={{
                        background: surfaceBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: 6,
                        padding: '8px 12px',
                        fontSize: 13,
                      }}
                    >
                      <div style={{ fontWeight: 600, color: primaryText }}>
                        第 {b.step || i + 1} 拍 {b.role ? `· ${b.role}` : ''}：{b.goal}
                      </div>
                      <div style={{ color: secondaryText, marginTop: 4 }}>
                        <strong style={{ color: '#f59e0b' }}>戏剧拐弯：</strong>{b.twistPoint || '—'}
                        {'  |  '}
                        <strong style={{ color: '#ec4899' }}>支线交织：</strong>{b.subplotWeave || '—'}
                        {'  |  '}
                        <strong style={{ color: '#06b6d4' }}>章末钩子：</strong>{b.hook || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ),
          }}
        />
      </Card>

      {/* 新建/编辑弹窗 */}
      <Modal
        title={editingItem ? `编辑剧情骨架：${editingItem.code}` : '新建爆款剧情骨架'}
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        onOk={handleSaveForm}
        confirmLoading={submitting}
        width={720}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={10}>
              <Form.Item name="code" label="唯一编码（留空自动生成）">
                <Input placeholder="如 urban_biz_005" disabled={!!editingItem} />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item name="title" label="骨架名称" rules={[{ required: true, message: '请输入骨架名称' }]}>
                <Input placeholder="如 A池·将错就错反杀围标局" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="layer" label="骨架层级" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'arc', label: '中观弧(3~5章)' },
                    { value: 'volume', label: '宏观卷(30~50章)' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="poolType" label="所属积木池" rules={[{ required: true }]}>
                <Select options={Object.entries(POOL_META).map(([k, v]) => ({ value: k, label: v.label }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="genreTags" label="适用题材（逗号分隔）">
                <Input placeholder="都市, 搞钱, 商战" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="summary" label="核心结构摘要">
            <TextArea rows={2} placeholder="一句话概括这套骨架的多线冲突与爽感特色" />
          </Form.Item>
          <Form.Item name="antiCopyGuard" label="换皮防复刻红线">
            <Input placeholder="严禁照搬原著具体人名、道具与行业桥段..." />
          </Form.Item>
          <Form.Item name="sourceRef" label="内部拆书溯源（仅管理展示，绝不注入提示词）">
            <Input placeholder="如：综合拆解自某都市商战神作" />
          </Form.Item>
          <Form.Item name="beatsText" label="抽象节拍数组 (JSON)" rules={[{ required: true }]}>
            <TextArea rows={8} style={{ fontFamily: 'monospace', fontSize: 12 }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* JSON 批量导入弹窗 */}
      <Modal
        title="JSON 批量导入剧情骨架（自动查重去重）"
        open={importVisible}
        onCancel={() => setImportVisible(false)}
        onOk={handleBatchImport}
        confirmLoading={importing}
        width={680}
      >
        <Paragraph style={{ color: secondaryText, fontSize: 13 }}>
          请粘贴标准骨架 JSON 数组（与 <code>data/benchmarks/plot_skeletons/seed.json</code> 格式一致），系统会自动按编码和语义相似度去重落盘。
        </Paragraph>
        <TextArea
          rows={12}
          value={importJsonText}
          onChange={(e) => setImportJsonText(e.target.value)}
          placeholder='[{"code": "arc_a_009", "title": "...", "layer": "arc", "poolType": "A_business", "genreTags": ["都市"], "beats": [...]}]'
          style={{ fontFamily: 'monospace', fontSize: 12 }}
        />
      </Modal>

      {/* 一键模拟多线混搭预览弹窗 */}
      <Modal
        title={
          <Space>
            <ApartmentOutlined />
            <span>模拟多线混搭抽取预览（A/D 主线 + B/C 副线 + 宏观卷）</span>
          </Space>
        }
        open={mixVisible}
        onCancel={() => setMixVisible(false)}
        footer={[
          <Button key="retry" type="primary" loading={mixLoading} onClick={() => handlePreviewMix()}>
            重新模拟抽取
          </Button>,
          <Button key="close" onClick={() => setMixVisible(false)}>
            关闭
          </Button>,
        ]}
        width={760}
      >
        <Space style={{ marginBottom: 12 }}>
          <span style={{ color: primaryText }}>测试题材：</span>
          <Select
            style={{ width: 140 }}
            value={mixGenre}
            onChange={(v) => {
              setMixGenre(v);
              handlePreviewMix(v);
            }}
            options={[
              { value: '都市', label: '都市' },
              { value: '搞钱', label: '都市搞钱' },
              { value: '商战', label: '都市商战' },
              { value: '金融', label: '都市金融' },
              { value: '日常', label: '都市日常' },
            ]}
          />
        </Space>

        {mixResult?.matched ? (
          <div
            style={{
              background: subSurfaceBg,
              border: `1px solid ${borderColor}`,
              borderRadius: 8,
              padding: 14,
              whiteSpace: 'pre-wrap',
              fontFamily: 'monospace',
              fontSize: 12,
              lineHeight: 1.7,
              color: primaryText,
              maxHeight: 420,
              overflowY: 'auto',
            }}
          >
            {mixResult.directive}
          </div>
        ) : (
          <Empty description={mixResult?.reason || '当前题材暂无可用骨架，系统将自动静默降级'} />
        )}
      </Modal>
    </div>
  );
};
