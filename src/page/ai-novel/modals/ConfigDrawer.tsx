import React, { useState } from 'react';
import {
  Drawer, Form, Input, Progress, Radio, InputNumber, Space, Button,
  Select, Card, Tag, Modal, Popconfirm, Tooltip, Divider
} from 'antd';
import {
  PlusOutlined, DeleteOutlined, CheckCircleFilled, ThunderboltOutlined,
  ApiOutlined, SettingOutlined, SwapOutlined
} from '@ant-design/icons';
import { PaperTheme } from '../types';

// 常用服务商快速填入模板
const PROVIDER_TEMPLATES = [
  {
    name: 'DeepSeek (官方)',
    baseUrl: 'https://api.deepseek.com/v1',
    modelName: 'deepseek-chat',
    temperature: 0.7,
    maxTokens: 8192,
    tag: '极高性价比 / 叙事出色 (官方上限 8192)',
    color: 'blue'
  },
  {
    name: 'SiliconFlow (硅基流动)',
    baseUrl: 'https://api.siliconflow.cn/v1',
    modelName: 'deepseek-ai/DeepSeek-V3',
    temperature: 0.7,
    maxTokens: 8192,
    tag: '高速稳定 / 丰富开源模型',
    color: 'purple'
  },
  {
    name: 'OpenAI (官方)',
    baseUrl: 'https://api.openai.com/v1',
    modelName: 'gpt-4o-mini',
    temperature: 0.7,
    maxTokens: 16384,
    tag: '通用逻辑强 (上限 16384)',
    color: 'green'
  },
  {
    name: 'Moonshot (Kimi)',
    baseUrl: 'https://api.moonshot.cn/v1',
    modelName: 'moonshot-v1-8k',
    temperature: 0.7,
    maxTokens: 8192,
    tag: '长上下文 / 逻辑连贯',
    color: 'orange'
  },
  {
    name: '智谱 AI (GLM-4)',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    modelName: 'glm-4-flash',
    temperature: 0.7,
    maxTokens: 8192,
    tag: '免费极速',
    color: 'cyan'
  },
  {
    name: 'Claude Sonnet 4.6 (本地 Antigravity)',
    baseUrl: 'http://127.0.0.1:8045/v1',
    modelName: 'claude-sonnet-4-6',
    temperature: 0.75,
    maxTokens: 64000,
    tag: '网文正文 T0 / 极低AI味 (上限 64000)',
    color: 'gold'
  },
  {
    name: 'Gemini 4 Neon Medium (本地 Antigravity)',
    baseUrl: 'http://127.0.0.1:8045/v1',
    modelName: 'gemini-4-neon-medium',
    temperature: 1.0,
    maxTokens: 65536,
    tag: 'Gemini 4 新一代高能写作 / 思考+输出共享 65536 上限',
    color: 'volcano'
  },
  {
    name: 'Gemini 3.1 Pro (本地 Antigravity)',
    baseUrl: 'http://127.0.0.1:8045/v1',
    modelName: 'gemini-3.1-pro-high',
    temperature: 1.0,
    maxTokens: 65535,
    tag: '长篇思考模型 / 大纲高推理 / 上限 65535',
    color: 'geekblue'
  },
  {
    name: '本地服务 (Ollama/8045)',
    baseUrl: 'http://127.0.0.1:8045/v1',
    modelName: 'claude-sonnet-4-6',
    temperature: 0.75,
    maxTokens: 64000,
    tag: '本地私有化',
    color: 'default'
  }
];

interface ConfigDrawerProps {
  open: boolean;
  onClose: () => void;
  apiConfig: any;
  setApiConfig: React.Dispatch<React.SetStateAction<any>>;
  configPresets?: any[];
  activePresetId?: number | null;
  onSwitchPreset?: (id: number) => void;
  onDeletePreset?: (id: number) => void;
  onSave: (isNew?: boolean, newName?: string) => void;
  onTest: () => void;
  loading: boolean;
  testingConfig: boolean;
  paperTheme?: PaperTheme;
}

export const ConfigDrawer: React.FC<ConfigDrawerProps> = ({
  open,
  onClose,
  apiConfig,
  setApiConfig,
  configPresets = [],
  activePresetId,
  onSwitchPreset,
  onDeletePreset,
  onSave,
  onTest,
  loading,
  testingConfig,
  paperTheme = 'dark',
}) => {
  const [isNewPresetModalOpen, setIsNewPresetModalOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');

  // 快捷填入模板
  const handleApplyTemplate = (tpl: typeof PROVIDER_TEMPLATES[0]) => {
    setApiConfig({
      ...apiConfig,
      name: tpl.name,
      baseUrl: tpl.baseUrl,
      modelName: tpl.modelName,
      temperature: tpl.temperature,
      maxTokens: tpl.maxTokens
    });
  };

  const handleConfirmSaveNew = () => {
    if (!newPresetName.trim()) return;
    onSave(true, newPresetName.trim());
    setIsNewPresetModalOpen(false);
    setNewPresetName('');
  };

  const currentActivePreset = configPresets.find(p => (activePresetId ? p.id === activePresetId : p.isActive) || (apiConfig?.id === p.id)) || configPresets[0];
  const currentActiveId = currentActivePreset?.id;

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <SettingOutlined style={{ color: '#ffd666' }} />
          <span>大模型配置管理（支持多 Key / 多预设一键切换）</span>
        </div>
      }
      placement="right"
      onClose={onClose}
      open={open}
      width={460}
      className="config-drawer"
      rootClassName={`novel-themed-drawer paper-theme-${paperTheme}`}
      bodyStyle={{ overflowX: 'hidden' }}
    >
      {/* 1. 顶部预设选择与快速切换 */}
      <Card
        size="small"
        style={{
          borderRadius: 8,
          marginBottom: 16,
          overflow: 'hidden'
        }}
        bodyStyle={{ padding: 12, overflow: 'hidden' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#ffd666', display: 'flex', alignItems: 'center', gap: 4 }}>
            <ApiOutlined style={{ color: '#ffd666' }} />
            <span>已保存的模型预设：</span>
          </span>
          <Button
            size="small"
            type="primary"
            icon={<PlusOutlined />}
            style={{ fontSize: 11, flexShrink: 0 }}
            onClick={() => {
              setNewPresetName('');
              setIsNewPresetModalOpen(true);
            }}
          >
            另存为新预设
          </Button>
        </div>

        {configPresets.length > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minWidth: 0 }}>
            <Select
              style={{ flex: 1, minWidth: 0, width: 0 }}
              value={currentActiveId}
              onChange={(newId) => onSwitchPreset && onSwitchPreset(newId)}
              popupMatchSelectWidth={false}
              dropdownStyle={{ maxWidth: 420 }}
              placeholder="选择已保存的模型预设"
              optionLabelProp="label"
            >
              {configPresets.map(preset => {
                const isActive = (activePresetId ? preset.id === activePresetId : preset.isActive) || (apiConfig?.id === preset.id);
                return (
                  <Select.Option
                    key={preset.id}
                    value={preset.id}
                    label={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: '100%', minWidth: 0, overflow: 'hidden' }}>
                        <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}>
                          {preset.name || `预设 #${preset.id}`}
                        </span>
                        <Tag style={{ margin: 0, fontSize: 10, padding: '0 4px', lineHeight: '16px', flexShrink: 0, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {preset.modelName || '默认模型'}
                        </Tag>
                      </div>
                    }
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 0', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isActive ? (
                          <CheckCircleFilled style={{ color: '#ffd666', fontSize: 13 }} />
                        ) : (
                          <span style={{ width: 13, height: 13, borderRadius: '50%', border: '1px solid #71717a', display: 'inline-block' }} />
                        )}
                        <span style={{ fontWeight: isActive ? 600 : 400, color: isActive ? '#ffd666' : 'inherit' }}>
                          {preset.name || `预设 #${preset.id}`}
                        </span>
                        <Tag style={{ margin: 0, fontSize: 10, padding: '0 4px', lineHeight: '16px' }}>
                          {preset.modelName || '默认模型'}
                        </Tag>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isActive && (
                          <Tag color="gold" style={{ margin: 0, fontSize: 10 }}>当前生效</Tag>
                        )}
                        {configPresets.length > 1 && (
                          <Popconfirm
                            title="确定删除此模型预设吗？"
                            okText="删除"
                            cancelText="取消"
                            onConfirm={(e) => {
                              e?.stopPropagation();
                              onDeletePreset && onDeletePreset(preset.id);
                            }}
                          >
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<DeleteOutlined style={{ fontSize: 12 }} />}
                              onClick={(e) => e.stopPropagation()}
                              style={{ width: 22, height: 22, padding: 0 }}
                            />
                          </Popconfirm>
                        )}
                      </div>
                    </div>
                  </Select.Option>
                );
              })}
            </Select>

            {configPresets.length > 1 && currentActivePreset && (
              <Popconfirm
                title={`确定删除预设「${currentActivePreset.name || currentActivePreset.id}」吗？`}
                okText="删除"
                cancelText="取消"
                onConfirm={() => onDeletePreset && onDeletePreset(currentActivePreset.id)}
              >
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  title="删除当前选中的预设"
                />
              </Popconfirm>
            )}
          </div>
        ) : (
          <div style={{ fontSize: 12, color: '#71717a', textAlign: 'center', padding: '10px 0' }}>
            暂无多预设配置，保存后将自动沉淀。
          </div>
        )}
      </Card>

      {/* 2. 常用服务商快捷模板 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#666', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
          <ThunderboltOutlined style={{ color: '#faad14' }} />
          <span>常用大模型服务商一键填入：</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {PROVIDER_TEMPLATES.map(tpl => (
            <Tooltip key={tpl.name} title={`${tpl.tag} (${tpl.baseUrl})`}>
              <Tag
                color={tpl.color}
                onClick={() => handleApplyTemplate(tpl)}
                style={{ cursor: 'pointer', fontSize: 11, padding: '2px 8px', borderRadius: 4, margin: 0 }}
              >
                + {tpl.name}
              </Tag>
            </Tooltip>
          ))}
        </div>
      </div>

      <Divider style={{ margin: '12px 0 16px' }} />

      {/* 3. 具体配置项编辑 */}
      <Form layout="vertical">
        <Form.Item label="预设备注名称">
          <Input
            value={apiConfig.name}
            onChange={e => setApiConfig({ ...apiConfig, name: e.target.value })}
            placeholder="例如: DeepSeek 主力模型, 硅基流动 V3"
          />
        </Form.Item>

        <Form.Item label="API Base URL (接口基地址)">
          <Input
            value={apiConfig.baseUrl}
            onChange={e => setApiConfig({ ...apiConfig, baseUrl: e.target.value })}
            placeholder="例如: https://api.deepseek.com/v1"
          />
        </Form.Item>

        <Form.Item label="API Key (密钥)">
          <Input.Password
            value={apiConfig.apiKey}
            onChange={e => setApiConfig({ ...apiConfig, apiKey: e.target.value })}
            placeholder="请输入您的私有 API 密钥"
          />
        </Form.Item>

        <Form.Item label="Model Name (模型名称)">
          <Input
            value={apiConfig.modelName}
            onChange={e => setApiConfig({ ...apiConfig, modelName: e.target.value })}
            placeholder="例如: deepseek-chat, gpt-4o-mini"
          />
        </Form.Item>

        <Form.Item
          label="Temperature (多样性温度)"
          extra="常规模型建议 0.7；若是 Gemini / 深度思考模型，官方强烈建议固定 1.0（系统底层已为大纲/正文/清洗全自动自适应三档思考预算）。"
        >
          <Progress
            percent={Math.min(100, Math.round((apiConfig.temperature || 0.7) * 100))}
            showInfo={false}
            strokeColor="#d4b106"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
            <span style={{ fontSize: 11, color: '#888' }}>更严谨连贯</span>
            <Radio.Group
              size="small"
              value={apiConfig.temperature}
              onChange={e => setApiConfig({ ...apiConfig, temperature: e.target.value })}
            >
              <Radio.Button value={0.3}>0.3</Radio.Button>
              <Radio.Button value={0.5}>0.5</Radio.Button>
              <Radio.Button value={0.7}>0.7</Radio.Button>
              <Radio.Button value={0.9}>0.9</Radio.Button>
              <Radio.Button value={1.0}>1.0 (思考模型)</Radio.Button>
            </Radio.Group>
            <span style={{ fontSize: 11, color: '#888' }}>更多脑洞灵感</span>
          </div>
        </Form.Item>

        <Form.Item
          label="Max Output Tokens (最大输出 Token 长度)"
          extra="思考模型（如 Gemini 3.8 Flash）内部思考与正文共享此预算，建议拉满至 65536（Claude 上限 64000 / Gemini 3.1 Pro 上限 65535 / DeepSeek-Chat 上限 8192），避免长考耗尽额度导致输出截断。"
        >
          <InputNumber
            value={apiConfig.maxTokens}
            onChange={val => setApiConfig({ ...apiConfig, maxTokens: val as number })}
            onBlur={() => {
              if (!apiConfig.maxTokens || apiConfig.maxTokens < 500) {
                setApiConfig({ ...apiConfig, maxTokens: 65536 });
              }
            }}
            min={500}
            max={65536}
            style={{ width: '100%' }}
            placeholder="默认: 65536"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, flexWrap: 'wrap', gap: 4 }}>
            <Radio.Group
              size="small"
              value={apiConfig.maxTokens}
              onChange={e => setApiConfig({ ...apiConfig, maxTokens: e.target.value })}
            >
              <Radio.Button value={8192}>8192 (DeepSeek)</Radio.Button>
              <Radio.Button value={16384}>16384</Radio.Button>
              <Radio.Button value={32768}>32768</Radio.Button>
              <Radio.Button value={64000}>64000 (Claude)</Radio.Button>
              <Radio.Button value={65536}>65536 (拉满)</Radio.Button>
            </Radio.Group>
          </div>
        </Form.Item>

        <Space style={{ width: '100%', display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
          <Button onClick={onTest} loading={testingConfig} ghost type="primary">
            测试当前 API 连通性
          </Button>
          <Button type="primary" onClick={() => onSave(false)} loading={loading}>
            保存当前配置
          </Button>
        </Space>
      </Form>

      {/* 另存为新预设 Modal */}
      <Modal
        title="另存为新模型预设"
        open={isNewPresetModalOpen}
        onOk={handleConfirmSaveNew}
        onCancel={() => setIsNewPresetModalOpen(false)}
        okText="确认保存"
        cancelText="取消"
      >
        <div style={{ margin: '15px 0' }}>
          <div style={{ marginBottom: 8, fontSize: 13, color: '#333' }}>请输入新预设的名称：</div>
          <Input
            placeholder="例如: DeepSeek V3、SiliconFlow、OpenAI 等"
            value={newPresetName}
            onChange={e => setNewPresetName(e.target.value)}
            onPressEnter={handleConfirmSaveNew}
            autoFocus
          />
        </div>
      </Modal>
    </Drawer>
  );
};
