import { Segmented, Space } from 'antd';

interface WieldingPreviewProps {
  wielded: boolean;
  onChange: (wielded: boolean) => void;
}

export default function WieldingPreview({ wielded, onChange }: WieldingPreviewProps) {
  return (
    <Space wrap>
      <span>手标表示仅握持时生效</span>
      <Segmented
        aria-label="握持状态预览"
        options={['已握持', '未握持']}
        value={wielded ? '已握持' : '未握持'}
        onChange={(value) => onChange(value === '已握持')}
      />
    </Space>
  );
}
